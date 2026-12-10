import fs from "fs";
import path from "path";
import Handlebars from "handlebars";
import nodemailer, { Transporter } from "nodemailer";

export interface SmtpConfig {
  host: string;
  port: number;
  user?: string;
  pass?: string;
  from: string;
}

// A sablonok a projekt gyökerében vannak (src/ és dist/ alól is két szinttel feljebb).
const TEMPLATES_DIR = path.join(__dirname, "..", "..", "templates");

/**
 * Email küldése SMTP-n keresztül (Nodemailer), Handlebars sablonokból.
 * A szolgáltató (Mailpit, Mailtrap, Gmail stb.) csak a konfigurációtól függ.
 */
export class EmailService {
  private readonly transporter: Transporter;
  private readonly welcomeTemplate: HandlebarsTemplateDelegate;

  constructor(private readonly config: SmtpConfig) {
    this.transporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      // 465-ös porton a kapcsolat kezdettől titkosított (SSL/TLS), a többin
      // a Nodemailer STARTTLS-sel vált titkosítottra, ha a szerver támogatja.
      secure: config.port === 465,
      auth: config.user ? { user: config.user, pass: config.pass } : undefined,
    });
    // A sablont induláskor egyszer olvassuk be és fordítjuk le; ha hiányzik,
    // az már indításkor kiderül, nem az első regisztrációnál.
    this.welcomeTemplate = this.loadTemplate("welcome.hbs");
  }

  async sendWelcomeEmail(to: string, name: string): Promise<void> {
    // A {{ }} kifejezéseket a Handlebars HTML-escape-eli, így a felhasználó
    // által megadott név nem tud HTML-t injektálni a levélbe.
    const html = this.welcomeTemplate({ name, email: to });
    await this.transporter.sendMail({
      from: this.config.from,
      to,
      subject: "Üdvözlünk a könyvtárban!",
      html,
    });
  }

  private loadTemplate(fileName: string): HandlebarsTemplateDelegate {
    const source = fs.readFileSync(path.join(TEMPLATES_DIR, fileName), "utf8");
    return Handlebars.compile(source);
  }
}
