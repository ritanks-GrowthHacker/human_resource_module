import nodemailer from 'nodemailer';

interface EmailConfig {
  service: string;
  user: string;
  pass: string;
}

interface EmailOptions {
  to: string | string[];
  subject: string;
  text?: string;
  html?: string;
  attachments?: Array<{
    filename: string;
    content?: string | Buffer;
    path?: string;
  }>;
}

interface PayslipData {
  employeeName: string;
  employeeEmail: string;
  employeeCode: string;
  department: string;
  designation: string;
  payPeriod: string;
  paymentDate: string;
  baseSalary: number;
  allowances: number;
  overtime: number;
  bonus: number;
  grossSalary: number;
  deductions: number;
  tax: number;
  netSalary: number;
  currency: string;
}

class EmailService {
  private transporter: nodemailer.Transporter;
  private config: EmailConfig;

  constructor() {
    this.config = {
      service: process.env.EMAIL_SERVICE || "gmail",
      user: process.env.EMAIL_USER || "",
      pass: process.env.EMAIL_PASS || "",
    };

    if (!this.config.user || !this.config.pass) {
      console.warn('⚠️ EMAIL_USER or EMAIL_PASS not set in environment variables');
    }

    this.transporter = nodemailer.createTransport({
      service: this.config.service,
      auth: {
        user: this.config.user,
        pass: this.config.pass,
      },
    });
  }

  async sendEmail(options: EmailOptions): Promise<{ success: boolean; messageId?: string; error?: string }> {
    try {
      const mailOptions = {
        from: this.config.user,
        to: options.to,
        subject: options.subject,
        text: options.text,
        html: options.html,
        attachments: options.attachments,
      };

      const response = await this.transporter.sendMail(mailOptions);
      
      console.log("✅ Email sent successfully:", response.messageId);
      return { 
        success: true, 
        messageId: response.messageId 
      };
    } catch (error) {
      console.error("❌ Error sending email:", error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      return { 
        success: false, 
        error: errorMessage 
      };
    }
  }

  async verifyConnection(): Promise<boolean> {
    try {
      await this.transporter.verify();
      console.log('✅ Email service connection verified');
      return true;
    } catch (error) {
      console.error("❌ Email service verification failed:", error);
      return false;
    }
  }

  // Send payslip email
  async sendPayslipEmail(payslipData: PayslipData): Promise<{ success: boolean; messageId?: string; error?: string }> {
    const formatCurrency = (amount: number) => {
      return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: payslipData.currency || 'INR',
      }).format(amount);
    };

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; }
            .container { max-width: 700px; margin: 0 auto; background: #fff; }
            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 40px 30px; text-align: center; }
            .header h1 { margin: 0; font-size: 28px; }
            .header p { margin: 10px 0 0 0; opacity: 0.9; }
            .content { padding: 30px; }
            .employee-info { background: #f8fafc; padding: 20px; border-radius: 8px; margin-bottom: 30px; }
            .employee-info table { width: 100%; border-collapse: collapse; }
            .employee-info td { padding: 8px 0; }
            .employee-info td:first-child { font-weight: bold; color: #4a5568; width: 150px; }
            .salary-section { margin: 20px 0; }
            .salary-section h3 { color: #2d3748; border-bottom: 2px solid #667eea; padding-bottom: 8px; margin-bottom: 15px; }
            .salary-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
            .salary-table th { background: #f7fafc; color: #2d3748; padding: 12px; text-align: left; font-weight: 600; }
            .salary-table td { padding: 12px; border-bottom: 1px solid #e2e8f0; }
            .salary-table tr:last-child td { border-bottom: none; }
            .amount { text-align: right; font-weight: 500; }
            .total-row { background: #f7fafc; font-weight: bold; }
            .net-salary { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; border-radius: 8px; text-align: center; margin: 20px 0; }
            .net-salary h2 { margin: 0 0 10px 0; font-size: 16px; opacity: 0.9; }
            .net-salary .amount-big { font-size: 36px; margin: 0; font-weight: bold; }
            .footer { background: #f7fafc; padding: 20px 30px; text-align: center; color: #64748b; font-size: 13px; border-top: 1px solid #e2e8f0; }
            .notice { background: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0; border-radius: 4px; }
            .notice p { margin: 0; color: #92400e; font-size: 14px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>💰 Salary Slip</h1>
              <p>Pay Period: ${payslipData.payPeriod}</p>
            </div>
            
            <div class="content">
              <div class="employee-info">
                <h3 style="margin: 0 0 15px 0; color: #2d3748;">Employee Information</h3>
                <table>
                  <tr>
                    <td>Employee Name:</td>
                    <td>${payslipData.employeeName}</td>
                  </tr>
                  <tr>
                    <td>Employee Code:</td>
                    <td>${payslipData.employeeCode}</td>
                  </tr>
                  <tr>
                    <td>Department:</td>
                    <td>${payslipData.department}</td>
                  </tr>
                  <tr>
                    <td>Designation:</td>
                    <td>${payslipData.designation}</td>
                  </tr>
                  <tr>
                    <td>Payment Date:</td>
                    <td>${payslipData.paymentDate}</td>
                  </tr>
                </table>
              </div>

              <div class="salary-section">
                <h3>💵 Earnings</h3>
                <table class="salary-table">
                  <thead>
                    <tr>
                      <th>Component</th>
                      <th class="amount">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>Basic Salary</td>
                      <td class="amount">${formatCurrency(payslipData.baseSalary)}</td>
                    </tr>
                    ${payslipData.allowances > 0 ? `
                    <tr>
                      <td>Allowances</td>
                      <td class="amount">${formatCurrency(payslipData.allowances)}</td>
                    </tr>
                    ` : ''}
                    ${payslipData.overtime > 0 ? `
                    <tr>
                      <td>Overtime Pay</td>
                      <td class="amount">${formatCurrency(payslipData.overtime)}</td>
                    </tr>
                    ` : ''}
                    ${payslipData.bonus > 0 ? `
                    <tr>
                      <td>Bonus</td>
                      <td class="amount">${formatCurrency(payslipData.bonus)}</td>
                    </tr>
                    ` : ''}
                    <tr class="total-row">
                      <td>Gross Salary</td>
                      <td class="amount">${formatCurrency(payslipData.grossSalary)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div class="salary-section">
                <h3>📉 Deductions</h3>
                <table class="salary-table">
                  <thead>
                    <tr>
                      <th>Component</th>
                      <th class="amount">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${payslipData.deductions > 0 ? `
                    <tr>
                      <td>Other Deductions</td>
                      <td class="amount">${formatCurrency(payslipData.deductions)}</td>
                    </tr>
                    ` : ''}
                    ${payslipData.tax > 0 ? `
                    <tr>
                      <td>Tax Deducted</td>
                      <td class="amount">${formatCurrency(payslipData.tax)}</td>
                    </tr>
                    ` : ''}
                    <tr class="total-row">
                      <td>Total Deductions</td>
                      <td class="amount">${formatCurrency(payslipData.deductions + payslipData.tax)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div class="net-salary">
                <h2>NET SALARY</h2>
                <p class="amount-big">${formatCurrency(payslipData.netSalary)}</p>
                <p style="margin: 10px 0 0 0; opacity: 0.9; font-size: 14px;">
                  In words: ${this.numberToWords(payslipData.netSalary)} Only
                </p>
              </div>

              <div class="notice">
                <p><strong>📌 Note:</strong> This is a system-generated payslip. Please verify the details and contact HR department for any discrepancies.</p>
              </div>
            </div>
            
            <div class="footer">
              <p><strong>Human Resource Management System</strong></p>
              <p>This is an automated notification. Please do not reply to this email.</p>
              <p>© ${new Date().getFullYear()} All rights reserved</p>
            </div>
          </div>
        </body>
      </html>
    `;

    const textContent = `
SALARY SLIP
Pay Period: ${payslipData.payPeriod}

EMPLOYEE INFORMATION
Name: ${payslipData.employeeName}
Employee Code: ${payslipData.employeeCode}
Department: ${payslipData.department}
Designation: ${payslipData.designation}
Payment Date: ${payslipData.paymentDate}

EARNINGS
Basic Salary: ${formatCurrency(payslipData.baseSalary)}
${payslipData.allowances > 0 ? `Allowances: ${formatCurrency(payslipData.allowances)}` : ''}
${payslipData.overtime > 0 ? `Overtime Pay: ${formatCurrency(payslipData.overtime)}` : ''}
${payslipData.bonus > 0 ? `Bonus: ${formatCurrency(payslipData.bonus)}` : ''}
Gross Salary: ${formatCurrency(payslipData.grossSalary)}

DEDUCTIONS
${payslipData.deductions > 0 ? `Other Deductions: ${formatCurrency(payslipData.deductions)}` : ''}
${payslipData.tax > 0 ? `Tax Deducted: ${formatCurrency(payslipData.tax)}` : ''}
Total Deductions: ${formatCurrency(payslipData.deductions + payslipData.tax)}

NET SALARY: ${formatCurrency(payslipData.netSalary)}

Note: This is a system-generated payslip. Please contact HR for any discrepancies.

Human Resource Management System
    `;

    return this.sendEmail({
      to: payslipData.employeeEmail,
      subject: `Payslip for ${payslipData.payPeriod} - ${payslipData.employeeName}`,
      html,
      text: textContent
    });
  }

  // Convert number to words (Indian numbering system)
  private numberToWords(num: number): string {
    if (num === 0) return 'Zero Rupees';

    const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
    const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
    const teens = ['Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];

    const convertLessThanThousand = (n: number): string => {
      if (n === 0) return '';
      if (n < 10) return ones[n];
      if (n < 20) return teens[n - 10];
      if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 !== 0 ? ' ' + ones[n % 10] : '');
      return ones[Math.floor(n / 100)] + ' Hundred' + (n % 100 !== 0 ? ' ' + convertLessThanThousand(n % 100) : '');
    };

    let integerPart = Math.floor(num);
    
    if (integerPart === 0) return 'Zero Rupees';

    let result = '';
    
    // Crores
    if (integerPart >= 10000000) {
      result += convertLessThanThousand(Math.floor(integerPart / 10000000)) + ' Crore ';
      integerPart %= 10000000;
    }
    
    // Lakhs
    if (integerPart >= 100000) {
      result += convertLessThanThousand(Math.floor(integerPart / 100000)) + ' Lakh ';
      integerPart %= 100000;
    }
    
    // Thousands
    if (integerPart >= 1000) {
      result += convertLessThanThousand(Math.floor(integerPart / 1000)) + ' Thousand ';
      integerPart %= 1000;
    }
    
    // Remaining
    if (integerPart > 0) {
      result += convertLessThanThousand(integerPart);
    }

    return result.trim() + ' Rupees';
  }
}

// Export singleton instance
export const emailService = new EmailService();
export type { PayslipData };