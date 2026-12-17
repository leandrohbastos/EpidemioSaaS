import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import crypto from "crypto";
import nodemailer from "nodemailer";
import { hashToken } from "@/lib/crypto";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

export async function POST(request: Request) {
  try {
    // 1. Rate Limiting por IP para evitar spam de emails / DoS
    const clientIp = getClientIp(request);
    const rateLimit = checkRateLimit(`forgot-pw:${clientIp}`, {
      limit: 3,                  // Máximo 3 pedidos por IP
      windowMs: 15 * 60 * 1000,  // Janela de 15 minutos
    });

    if (!rateLimit.success) {
      const waitSeconds = Math.ceil(rateLimit.resetMs / 1000);
      return NextResponse.json(
        { error: `Muitas solicitações. Aguarde ${Math.ceil(waitSeconds / 60)} minutos antes de tentar novamente.` },
        { 
          status: 429,
          headers: { 'Retry-After': String(waitSeconds) }
        }
      );
    }

    const body = await request.json().catch(() => null);
    if (!body || !body.email || typeof body.email !== 'string') {
      return NextResponse.json({ error: "E-mail é obrigatório." }, { status: 400 });
    }

    const email = body.email.trim().toLowerCase();

    const user = await prisma.adminUser.findUnique({
      where: { email },
    });

    // Resposta uniforme independente de o e-mail existir (evita enumeração de contas)
    const genericResponse = {
      message: "Se o e-mail informado estiver cadastrado, as instruções para redefinição foram enviadas."
    };

    if (!user) {
      return NextResponse.json(genericResponse);
    }

    // 2. Gera token criptograficamente seguro (32 bytes hex)
    const rawResetToken = crypto.randomBytes(32).toString("hex");
    
    // 3. Hashing do token com SHA-256 antes de salvar no banco (OWASP)
    const hashedResetToken = hashToken(rawResetToken);
    
    // 4. Expiração curta de 15 minutos (ao invés de 1 hora)
    const resetTokenExpires = new Date(Date.now() + 15 * 60 * 1000);

    await prisma.adminUser.update({
      where: { id: user.id },
      data: {
        resetToken: hashedResetToken,
        resetTokenExpires,
      },
    });

    // 5. Configuração segura de envio de e-mail (apenas se SMTP configurado)
    if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT) || 587,
        secure: Number(process.env.SMTP_PORT) === 465,
        connectionTimeout: 5000,
        greetingTimeout: 5000,
        socketTimeout: 5000,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });

      const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
      const resetUrl = `${baseUrl.replace(/\/+$/, '')}/admin/reset-password?token=${rawResetToken}`;

      const mailOptions = {
        from: '"EpidemioSaaS Suporte" <no-reply@epidemiosaas.com.br>',
        to: user.email,
        subject: "Redefinição de Senha - EpidemioSaaS",
        text: `Você solicitou a redefinição de sua senha. Utilize o link a seguir em até 15 minutos: ${resetUrl}`,
        html: `
          <h3>Redefinição de Senha</h3>
          <p>Você solicitou a redefinição da sua senha de acesso ao EpidemioSaaS.</p>
          <p>Clique no link abaixo para criar uma nova senha (válido por 15 minutos):</p>
          <p><a href="${resetUrl}">${resetUrl}</a></p>
          <br/>
          <p>Se você não solicitou esta alteração, ignore esta mensagem com segurança.</p>
        `,
      };

      await transporter.sendMail(mailOptions);
    } else {
      console.warn('[Security Auth]: SMTP não configurado. Token gerado com segurança em ambiente não-produtivo.');
    }

    return NextResponse.json(genericResponse);

  } catch (error) {
    console.error("[Security Forgot-Password Error]:", error instanceof Error ? error.message : 'Unknown error');
    return NextResponse.json({ error: "Erro interno ao processar solicitação." }, { status: 500 });
  }
}
