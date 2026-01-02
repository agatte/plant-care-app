// Email templates for plant watering notifications

export const generateWateringReminderEmail = (user, plantsToWater, overduePlants = []) => {
  const userName = user.name || 'there';
  const totalPlants = plantsToWater.length;
  
  return {
    subject: totalPlants === 1 
      ? `🌱 Time to water ${plantsToWater[0].name}!`
      : `🌱 ${totalPlants} plant${totalPlants > 1 ? 's' : ''} need watering today`,
    
    html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      line-height: 1.6;
      color: #333;
      background-color: #f5f5f5;
      margin: 0;
      padding: 0;
    }
    .container {
      max-width: 600px;
      margin: 0 auto;
      background-color: #ffffff;
    }
    .header {
      background: linear-gradient(135deg, #10b981 0%, #059669 100%);
      padding: 40px 20px;
      text-align: center;
    }
    .header h1 {
      color: #ffffff;
      margin: 0;
      font-size: 28px;
    }
    .header p {
      color: #d1fae5;
      margin: 10px 0 0 0;
      font-size: 16px;
    }
    .content {
      padding: 30px 20px;
    }
    .greeting {
      font-size: 18px;
      margin-bottom: 20px;
      color: #111827;
    }
    .plant-card {
      background-color: #f9fafb;
      border-left: 4px solid #10b981;
      padding: 15px;
      margin-bottom: 15px;
      border-radius: 8px;
    }
    .plant-card.overdue {
      border-left-color: #ef4444;
      background-color: #fef2f2;
    }
    .plant-name {
      font-size: 18px;
      font-weight: 600;
      color: #111827;
      margin: 0 0 5px 0;
    }
    .plant-details {
      font-size: 14px;
      color: #6b7280;
      margin: 5px 0;
    }
    .plant-details strong {
      color: #374151;
    }
    .overdue-badge {
      display: inline-block;
      background-color: #fee2e2;
      color: #991b1b;
      padding: 4px 12px;
      border-radius: 12px;
      font-size: 12px;
      font-weight: 600;
      margin-top: 8px;
    }
    .cta-button {
      display: inline-block;
      background: linear-gradient(135deg, #10b981 0%, #059669 100%);
      color: #ffffff;
      text-decoration: none;
      padding: 14px 28px;
      border-radius: 8px;
      font-weight: 600;
      margin: 20px 0;
      text-align: center;
    }
    .cta-button:hover {
      opacity: 0.9;
    }
    .footer {
      background-color: #f9fafb;
      padding: 20px;
      text-align: center;
      font-size: 12px;
      color: #6b7280;
      border-top: 1px solid #e5e7eb;
    }
    .footer a {
      color: #10b981;
      text-decoration: none;
    }
    .divider {
      height: 1px;
      background-color: #e5e7eb;
      margin: 20px 0;
    }
    .tips {
      background-color: #eff6ff;
      border-left: 4px solid #3b82f6;
      padding: 15px;
      margin: 20px 0;
      border-radius: 8px;
    }
    .tips-title {
      font-weight: 600;
      color: #1e40af;
      margin: 0 0 8px 0;
      font-size: 14px;
    }
    .tips-text {
      color: #1e40af;
      margin: 0;
      font-size: 13px;
      line-height: 1.5;
    }
  </style>
</head>
<body>
  <div class="container">
    <!-- Header -->
    <div class="header">
      <h1>🌱 Plant Care Reminder</h1>
      <p>Your plants are thirsty!</p>
    </div>

    <!-- Content -->
    <div class="content">
      <p class="greeting">Hi ${userName}!</p>
      
      ${overduePlants.length > 0 ? `
        <p style="color: #dc2626; font-weight: 600; margin-bottom: 20px;">
          ⚠️ You have ${overduePlants.length} overdue plant${overduePlants.length > 1 ? 's' : ''} that need immediate attention!
        </p>
      ` : ''}

      <p style="margin-bottom: 25px;">
        ${totalPlants === 1 
          ? `Your plant <strong>${plantsToWater[0].name}</strong> needs watering today.`
          : `You have <strong>${totalPlants} plants</strong> that need watering today.`
        }
      </p>

      ${overduePlants.length > 0 ? `
        <h3 style="color: #dc2626; margin-top: 0;">Overdue Plants</h3>
        ${overduePlants.map(plant => {
          const daysOverdue = Math.ceil((new Date() - new Date(plant.nextWateringDate)) / (1000 * 60 * 60 * 24));
          return `
            <div class="plant-card overdue">
              <p class="plant-name">${plant.name}</p>
              <p class="plant-details"><strong>Type:</strong> ${plant.type}</p>
              <p class="plant-details"><strong>Location:</strong> ${plant.location}</p>
              <span class="overdue-badge">Overdue by ${daysOverdue} day${daysOverdue > 1 ? 's' : ''}</span>
            </div>
          `;
        }).join('')}
        <div class="divider"></div>
      ` : ''}

      ${plantsToWater.filter(p => !overduePlants.find(op => op.id === p.id)).length > 0 ? `
        <h3 style="color: #059669; margin-top: 0;">Due Today</h3>
        ${plantsToWater.filter(p => !overduePlants.find(op => op.id === p.id)).map(plant => `
          <div class="plant-card">
            <p class="plant-name">${plant.name}</p>
            <p class="plant-details"><strong>Type:</strong> ${plant.type}</p>
            <p class="plant-details"><strong>Location:</strong> ${plant.location}</p>
            <p class="plant-details"><strong>Watering Frequency:</strong> Every ${plant.wateringFrequency} days</p>
          </div>
        `).join('')}
      ` : ''}

      <div style="text-align: center; margin: 30px 0;">
        <a href="${process.env.FRONTEND_URL || 'https://outstanding-commitment-production.up.railway.app'}/dashboard" class="cta-button">
          Open Plant Care App
        </a>
      </div>

      <div class="tips">
        <p class="tips-title">💡 Quick Tip</p>
        <p class="tips-text">
          Check your plants before watering! Stick your finger 1-2 inches into the soil. 
          If it's still moist, you can wait another day or two.
        </p>
      </div>
    </div>

    <!-- Footer -->
    <div class="footer">
      <p>You're receiving this email because you enabled watering reminders in your Plant Care App settings.</p>
      <p style="margin-top: 10px;">
        <a href="${process.env.FRONTEND_URL || 'https://outstanding-commitment-production.up.railway.app'}/dashboard">Manage notifications</a> · 
        <a href="mailto:${process.env.ADMIN_EMAIL || 'support@plantcare.app'}">Contact Support</a>
      </p>
      <p style="margin-top: 15px; color: #9ca3af;">
        © ${new Date().getFullYear()} Plant Care App. Happy gardening! 🌿
      </p>
    </div>
  </div>
</body>
</html>
    `,
    
    text: `
Hi ${userName}!

${overduePlants.length > 0 ? `⚠️ OVERDUE PLANTS (${overduePlants.length})\n` : ''}
${overduePlants.map(plant => {
  const daysOverdue = Math.ceil((new Date() - new Date(plant.nextWateringDate)) / (1000 * 60 * 60 * 24));
  return `- ${plant.name} (${plant.type}) - Overdue by ${daysOverdue} day${daysOverdue > 1 ? 's' : ''}`;
}).join('\n')}

${plantsToWater.filter(p => !overduePlants.find(op => op.id === p.id)).length > 0 ? `\nDUE TODAY (${plantsToWater.filter(p => !overduePlants.find(op => op.id === p.id)).length})\n` : ''}
${plantsToWater.filter(p => !overduePlants.find(op => op.id === p.id)).map(plant => 
  `- ${plant.name} (${plant.type}) in ${plant.location}`
).join('\n')}

Open your Plant Care App: ${process.env.FRONTEND_URL || 'https://outstanding-commitment-production.up.railway.app'}/dashboard

💡 Tip: Check soil moisture before watering!

---
Manage your notification settings: ${process.env.FRONTEND_URL || 'https://outstanding-commitment-production.up.railway.app'}/dashboard
    `
  };
};

export const generateWeeklySummaryEmail = (user, plants) => {
  const userName = user.name || 'there';
  const upcomingThisWeek = plants.filter(plant => {
    const daysUntil = Math.ceil((new Date(plant.nextWateringDate) - new Date()) / (1000 * 60 * 60 * 24));
    return daysUntil >= 0 && daysUntil <= 7;
  });

  return {
    subject: '🌱 Your Weekly Plant Care Summary',
    html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; background: #fff; }
    .header { background: linear-gradient(135deg, #10b981 0%, #059669 100%); padding: 40px 20px; text-align: center; color: #fff; }
    .content { padding: 30px 20px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🌱 Weekly Summary</h1>
    </div>
    <div class="content">
      <p>Hi ${userName}!</p>
      <p>Here's your plant care schedule for this week:</p>
      <p><strong>${upcomingThisWeek.length} plant${upcomingThisWeek.length !== 1 ? 's' : ''} need${upcomingThisWeek.length === 1 ? 's' : ''} watering this week.</strong></p>
      <p style="text-align: center; margin: 30px 0;">
        <a href="${process.env.FRONTEND_URL}/dashboard" style="background: #10b981; color: #fff; padding: 14px 28px; text-decoration: none; border-radius: 8px; display: inline-block;">View Dashboard</a>
      </p>
    </div>
  </div>
</body>
</html>
    `,
    text: `Hi ${userName}!\n\nYou have ${upcomingThisWeek.length} plant${upcomingThisWeek.length !== 1 ? 's' : ''} that need watering this week.\n\nView your dashboard: ${process.env.FRONTEND_URL}/dashboard`
  };
};
