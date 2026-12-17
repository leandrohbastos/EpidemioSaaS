import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import bcrypt from "bcryptjs";
import { hashToken } from "@/lib/crypto";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

export async function POST(request: Request) {
  try {
    // 1. Rate limiting contra brute force de tokens
    const clientIp = getClientIp(request);
    const rateLimit = checkRateLimit(`reset-pw:${clientIp}`, {
      limit: 5,
      windowMs: 15 * 60 * 1000,
    });

    if (!rateLimit.success) {
      return NextResponse.json(
        { error: "Muitas tentativas. Aguarde alguns minutos antes de tentar novamente." },
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: "Payload inválido." }, { status: 400 });
    }

    const { token, newPassword } = body;

    if (!token || !newPassword || typeof token !== 'string' || typeof newPassword !== 'string') {
      return NextResponse.json({ error: "Token e nova senha são obrigatórios." }, { status: 400 });
    }

    // 2. Política de senha forte (mínimo 8 caracteres, contendo letras e números)
    if (newPassword.length < 8) {
      return NextResponse.json(
        { error: "A nova senha deve ter no mínimo 8 caracteres." },
        { status: 400 }
      );
    }

    if (!/[A-Za-z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
      return NextResponse.json(
        { error: "A nova senha deve conter pelo menos uma letra e um número." },
        { status: 400 }
      );
    }

    // 3. Hashing do token recebido para buscar e invalidar atomicamente no banco (anti-TOCTOU)
    const hashedToken = hashToken(token.trim());

    // 4. Hash seguro da nova senha com bcrypt (fator de custo 12)
    const salt = await bcrypt.genSalt(12);
    const passwordHash = await bcrypt.hash(newPassword, salt);

    // 5. Consome o token atomicamente, salva nova senha e incrementa tokenVersion (revoga JWTs antigos)
    const updated = await prisma.adminUser.updateMany({
      where: {
        resetToken: hashedToken,
        resetTokenExpires: {
          gt: new Date(),
        },
      },
      data: {
        passwordHash,
        resetToken: null,
        resetTokenExpires: null,
        tokenVersion: { increment: 1 },
      },
    });

    if (updated.count === 0) {
      return NextResponse.json(
        { error: "Token inválido, expirado ou já utilizado." },
        { status: 400 }
      );
    }

    return NextResponse.json({ message: "Senha redefinida com sucesso!" });

  } catch (error) {
    console.error("[Security Reset-Password Error]:", error instanceof Error ? error.message : 'Unknown error');
    return NextResponse.json({ error: "Erro interno ao redefinir senha." }, { status: 500 });
  }
}
