import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import crypto from "crypto";
import nodemailer from "nodemailer";

const prisma = new PrismaClient();

export async function POST(request: Request) {
  try {
    const { email } = await request.json();

    if (!email) {
      return NextResponse.json({ error: "E-mail é obrigatório" }, { status: 400 });
    }

    const user = await prisma.adminUser.findUnique({
      where: { email },
    });

    if (!user) {
      // Retornar 200 de qualquer forma por segurança, para não vazar emails
      return NextResponse.json({ message: "Se o e-mail existir, um link de recuperação foi enviado." });
    }

    // Gera o token
    const resetToken = crypto.randomBytes(32).toString("hex");
    const resetTokenExpires = new Date(Date.now() + 3600000); // 1 hora de expiração

    // Atualiza o usuário com o token
    await prisma.adminUser.update({
      where: { id: user.id },
      data: {
        resetToken,
        resetTokenExpires,
      },
    });

    // Configura o nodemailer (test account Ethereal)
    let transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.ethereal.email',
      port: Number(process.env.SMTP_PORT) || 587,
      auth: {
        user: process.env.SMTP_USER || 'test', 
        pass: process.env.SMTP_PASS || 'test'
      }
    });

    // Se estivermos em dev sem variaveis de ambiente SMTP definidas, criamos uma conta Ethereal na hora (mock)
    if (!process.env.SMTP_HOST) {
      const testAccount = await nodemailer.createTestAccount();
      transporter = nodemailer.createTransport({
        host: "smtp.ethereal.email",
        port: 587,
        secure: false, // true for 465, false for other ports
        auth: {
          user: testAccount.user, // generated ethereal user
          pass: testAccount.pass, // generated ethereal password
        },
      });
    }

    const resetUrl = `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3050'}/admin/reset-password?token=${resetToken}`;

    const mailOptions = {
      from: '"EpidemioSaaS" <no-reply@epidemiosaas.com.br>',
      to: user.email,
      subject: "Recuperação de Senha - EpidemioSaaS",
      text: `Você solicitou a recuperação de senha. Acesse o link para redefinir: ${resetUrl}`,
      html: `
        <h3>Recuperação de Senha</h3>
        <p>Você solicitou a recuperação de senha.</p>
        <p>Acesse o link abaixo para redefinir sua senha:</p>
        <a href="${resetUrl}">${resetUrl}</a>
        <br/><br/>
        <p>Este link expira em 1 hora.</p>
        <p>Se não foi você, ignore este e-mail.</p>
      `,
    };

    const info = await transporter.sendMail(mailOptions);
    
    // Mostra no console o link do Ethereal para testes locais
    if (!process.env.SMTP_HOST) {
      console.log("Preview URL: %s", nodemailer.getTestMessageUrl(info));
    }

    return NextResponse.json({ message: "Se o e-mail existir, um link de recuperação foi enviado." });

  } catch (error) {
    console.error("Erro no forgot-password:", error);
    return NextResponse.json({ error: "Erro interno do servidor." }, { status: 500 });
  }
}
