import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

export async function POST(request: Request) {
  try {
    const { token, newPassword } = await request.json();

    if (!token || !newPassword) {
      return NextResponse.json({ error: "Token e nova senha são obrigatórios." }, { status: 400 });
    }

    if (newPassword.length < 6) {
      return NextResponse.json({ error: "A nova senha deve ter no mínimo 6 caracteres." }, { status: 400 });
    }

    // Busca o usuário pelo token que não esteja expirado
    const user = await prisma.adminUser.findFirst({
      where: {
        resetToken: token,
        resetTokenExpires: {
          gt: new Date(), // A data de expiração deve ser maior que agora
        },
      },
    });

    if (!user) {
      return NextResponse.json({ error: "Token inválido ou expirado." }, { status: 400 });
    }

    // Hash da nova senha
    const passwordHash = await bcrypt.hash(newPassword, 10);

    // Atualiza a senha e invalida o token
    await prisma.adminUser.update({
      where: { id: user.id },
      data: {
        passwordHash,
        resetToken: null,
        resetTokenExpires: null,
      },
    });

    return NextResponse.json({ message: "Senha redefinida com sucesso!" });

  } catch (error) {
    console.error("Erro no reset-password:", error);
    return NextResponse.json({ error: "Erro interno do servidor." }, { status: 500 });
  }
}
