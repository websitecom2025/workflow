import nodemailer from 'nodemailer';
import { NextResponse } from 'next/server';

export async function POST(request) {
  try {
    // 1. Menerima Sinyal Data dari Customer Page
    const { senderEmail, senderPass, to, cc, subject, htmlData } = await request.json();

    // 2. Proteksi Anti-Error (Jika Admin Belum Set Password Email di Setting)
    if (!senderEmail || !senderPass || !to) {
      return NextResponse.json(
        { error: "Kredensial SMTP atau Penerima belum disetting di Admin Hub." },
        { status: 400 }
      );
    }

    // 3. Konfigurasi Mesin Transporter (Merespon Setting Gmail Khusus)
    const transporter = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true, // Gunakan SSL
      auth: {
        user: senderEmail,
        pass: senderPass,
      },
    });

    // 4. Merakit Paket Email Sesuai Tuntutan Enterprise
    const mailOptions = {
      from: `"Studio Reservation System" <${senderEmail}>`,
      to: to,
      cc: cc ? cc : undefined, // Otomatis CC ke Kapster jika kapster punya email
      subject: subject,
      html: htmlData,
    };

    // 5. Eksekusi Tembakan Email!
    const info = await transporter.sendMail(mailOptions);
    
    // 6. Konfirmasi Sukses ke Frontend
    return NextResponse.json({ success: true, messageId: info.messageId });
    
  } catch (error) {
    console.error("GAGAL MENGIRIM EMAIL INTERNAL:", error);
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}
