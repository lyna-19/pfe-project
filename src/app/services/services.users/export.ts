import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class ExportService {

  exportToCSV(data: any[], filename: string) {
    if (!data || data.length === 0) return;
    
    const headers = Object.keys(data[0]);
    const rows = [headers.join(',')];
    
    for (const row of data) {
      const values = headers.map(header => {
        let value = row[header] || '';
        if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
          value = `"${value.replace(/"/g, '""')}"`;
        }
        return value;
      });
      rows.push(values.join(','));
    }
    
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filename}_${new Date().toISOString().slice(0, 19)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  exportConversationToCSV(messages: any[], title: string) {
    const data = messages.map((msg, index) => ({
      'N°': index + 1,
      'Rôle': msg.role === 'user' ? 'Utilisateur' : 'Assistant BI',
      'Message': msg.text.replace(/\n/g, ' '),
      'Heure': msg.time
    }));
    this.exportToCSV(data, title);
  }

  exportToPDF(content: string, title: string) {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>${title}</title>
        <meta charset="UTF-8">
        <style>
          body {
            font-family: 'Segoe UI', Arial, sans-serif;
            padding: 40px;
            max-width: 800px;
            margin: 0 auto;
          }
          h1 {
            color: #3b7fe8;
            border-bottom: 2px solid #3b7fe8;
            padding-bottom: 10px;
          }
          .date {
            color: #666;
            font-size: 12px;
            margin-bottom: 30px;
          }
          .footer {
            margin-top: 50px;
            font-size: 11px;
            color: #999;
            text-align: center;
            border-top: 1px solid #ddd;
            padding-top: 20px;
          }
        </style>
      </head>
      <body>
        <h1>${this.escapeHtml(title)}</h1>
        <div class="date">Généré le : ${new Date().toLocaleString()}</div>
        <div>${content}</div>
        <div class="footer">VALUE Smart BI System</div>
      </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.print();
  }

  exportMessagesToPDF(messages: any[], title: string) {
    let content = '';
    for (const msg of messages) {
      const roleName = msg.role === 'user' ? '👤 Utilisateur' : '🤖 Assistant BI';
      const bgColor = msg.role === 'user' ? '#e8f0fe' : '#f0f0f0';
      const borderColor = msg.role === 'user' ? '#3b7fe8' : '#10b981';
      content += `
        <div style="margin-bottom: 20px; padding: 15px; border-left: 4px solid ${borderColor}; background: ${bgColor}; border-radius: 8px;">
          <div style="font-weight: bold; margin-bottom: 8px;">${roleName}</div>
          <div>${this.escapeHtml(msg.text)}</div>
          <div style="font-size: 10px; color: #999; margin-top: 8px;">${msg.time}</div>
        </div>
      `;
    }
    this.exportToPDF(content, title);
  }

  private escapeHtml(text: string): string {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
}