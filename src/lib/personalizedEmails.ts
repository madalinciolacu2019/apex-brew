/**
 * APEX F1 & F1xRestaurant Personalized Email Generator
 * High-performance, responsive HTML email templates with precision F1 telemetry styling.
 */
import { getCanonicalSiteUrl } from '@/lib/siteConfig';

export interface PersonalizedEmailPayload {
  brand: 'restaurant' | 'coffee';
  recipientName: string;
  recipientEmail: string;
  category?: string;
  subject?: string;
  userMessage?: string;
  customDetails?: {
    reservationId?: string;
    guestsCount?: number;
    date?: string;
    timeSlot?: string;
    seatingArea?: string;
    occasion?: string;
    specialRequests?: string;
    blendName?: string;
    roastLevel?: string;
    caffeineScore?: string;
    aerodynamicRating?: string;
    flavorNotes?: string[];
    orderId?: string;
    totalAmount?: number;
    itemsSummary?: string;
    dispatchCode?: string;
  };
  customApiKey?: string;
}

export interface GeneratedEmailResult {
  subject: string;
  html: string;
  text: string;
  previewSnippet: string;
  senderName: string;
  senderEmail: string;
  dispatchId: string;
}

export function generatePersonalizedEmail(payload: PersonalizedEmailPayload): GeneratedEmailResult {
  const dispatchId = payload.customDetails?.dispatchCode || 
    payload.customDetails?.reservationId || 
    payload.customDetails?.orderId || 
    `APX-${Math.floor(1000 + Math.random() * 9000)}`;

  const recipientFirstName = payload.recipientName.trim().split(' ')[0] || 'VIP Driver';
  const isRestaurant = payload.brand === 'restaurant';

  if (isRestaurant) {
    return generateRestaurantEmail(payload, dispatchId, recipientFirstName);
  } else {
    return generateCoffeeEmail(payload, dispatchId, recipientFirstName);
  }
}

function generateRestaurantEmail(
  payload: PersonalizedEmailPayload, 
  dispatchId: string, 
  firstName: string
): GeneratedEmailResult {
  const siteBaseUrl = getCanonicalSiteUrl();
  const isBooking = Boolean(payload.customDetails?.guestsCount || payload.customDetails?.reservationId || payload.category?.includes('reservation'));
  const guests = payload.customDetails?.guestsCount || 2;
  const seating = payload.customDetails?.seatingArea || 'Trackside Grand Prix View';
  const dateStr = payload.customDetails?.date || new Date(Date.now() + 86400000).toISOString().split('T')[0];
  const timeStr = payload.customDetails?.timeSlot || '19:30 GP Session';
  const occasion = payload.customDetails?.occasion || 'VIP Paddock Dining';
  const requests = payload.customDetails?.specialRequests || payload.userMessage || 'None specified';

  const defaultSubject = isBooking
    ? `🏁 VIP Table Confirmed: Welcome ${payload.recipientName} [${dispatchId}]`
    : `🏎️ F1xRestaurant Concierge Response: In Touch with ${payload.recipientName} [${dispatchId}]`;

  const subject = payload.subject || defaultSubject;
  const senderName = "F1xRestaurant Maître D' Alessandro Rossi";
  const senderEmail = "hospitality@apexbrews.com";

  const previewSnippet = isBooking
    ? `Your VIP Paddock Table for ${guests} guests on ${dateStr} at ${timeStr} is locked in. Maître D' notes inside.`
    : `Thank you for contacting F1xRestaurant Hospitality. Our team has reviewed your telemetry request.`;

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${subject}</title>
  <style>
    body { margin: 0; padding: 0; background-color: #06070a; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #ffffff; }
    .container { max-width: 640px; margin: 0 auto; background-color: #0b0d13; border: 1px solid #1f2430; border-radius: 12px; overflow: hidden; }
    .header { background: linear-gradient(135deg, #160303 0%, #06070a 100%); padding: 32px 28px; text-align: center; border-bottom: 2px solid #E10600; }
    .brand-badge { display: inline-block; background-color: #E10600; color: #ffffff; font-size: 11px; font-weight: 900; letter-spacing: 3px; padding: 4px 12px; border-radius: 4px; text-transform: uppercase; margin-bottom: 12px; }
    .brand-title { font-size: 26px; font-weight: 900; letter-spacing: 2px; color: #ffffff; margin: 0; text-transform: uppercase; font-style: italic; }
    .brand-sub { font-size: 11px; letter-spacing: 4px; color: #FFD700; margin-top: 6px; text-transform: uppercase; }
    .body { padding: 32px 28px; }
    .salutation { font-size: 20px; font-weight: 800; color: #ffffff; margin-bottom: 16px; letter-spacing: 0.5px; }
    .intro-text { font-size: 15px; line-height: 1.6; color: #cbd5e1; margin-bottom: 24px; }
    .telemetry-card { background: rgba(255, 255, 255, 0.03); border: 1px solid rgba(225, 6, 0, 0.3); border-radius: 8px; padding: 20px; margin-bottom: 28px; position: relative; }
    .telemetry-tag { font-size: 10px; font-weight: 800; letter-spacing: 2px; color: #E10600; text-transform: uppercase; margin-bottom: 12px; display: block; }
    .maitre-message { background: #12151e; border-left: 3px solid #FFD700; padding: 16px 20px; border-radius: 0 8px 8px 0; margin-bottom: 28px; }
    .maitre-title { font-size: 11px; font-weight: 800; letter-spacing: 2px; color: #FFD700; text-transform: uppercase; margin-bottom: 6px; }
    .maitre-body { font-size: 14px; line-height: 1.5; color: #e2e8f0; font-style: italic; }
    .btn-action { display: inline-block; background-color: #E10600; color: #ffffff; font-size: 13px; font-weight: 800; letter-spacing: 2px; text-transform: uppercase; text-decoration: none; padding: 14px 28px; border-radius: 6px; box-shadow: 0 4px 20px rgba(225, 6, 0, 0.4); margin: 8px 0; }
    .footer { background-color: #06070a; padding: 24px 28px; text-align: center; border-top: 1px solid #171b24; font-size: 11px; color: #64748b; line-height: 1.6; }
  </style>
</head>
<body>
  <div style="padding: 20px 10px;">
    <div class="container">
      
      <!-- Top Red Racing Accent -->
      <div style="height: 4px; background: linear-gradient(90deg, #E10600, #FFD700, #E10600);"></div>

      <!-- Header -->
      <div class="header">
        <div class="brand-badge">GRAND PRIX HOSPITALITY</div>
        <h1 class="brand-title">APEX BISTRO &amp; LOUNGE</h1>
        <div class="brand-sub">HAUTE CUISINE • PIT WALL BISTRO</div>
      </div>

      <!-- Content -->
      <div class="body">
        <div class="salutation">Buonasera, Driver ${payload.recipientName}!</div>
        
        <p class="intro-text">
          ${isBooking 
            ? `Your VIP Table Reservation at <strong>F1xRestaurant Paddock</strong> has been entered into the active race schedule. Our kitchen pass and sommelier brigade have received your configuration.` 
            : `Thank you for reaching out to <strong>F1xRestaurant VIP Hospitality</strong>. Our Maître D' team has prioritized your inquiry and processed your telemetry message.`}
        </p>

        <!-- Telemetry Card -->
        <div class="telemetry-card">
          <span class="telemetry-tag">TELEMETRY RESERVATION PASS #${dispatchId}</span>
          
          <table style="width: 100%; border-collapse: collapse;">
            <tr style="border-bottom: 1px solid rgba(255,255,255,0.06);">
              <td style="padding: 8px 0; font-size: 12px; color: #94a3b8; text-transform: uppercase;">Guest Registry</td>
              <td style="padding: 8px 0; font-size: 13px; font-weight: 700; color: #ffffff; text-align: right;">${payload.recipientName} (${payload.recipientEmail})</td>
            </tr>
            <tr style="border-bottom: 1px solid rgba(255,255,255,0.06);">
              <td style="padding: 8px 0; font-size: 12px; color: #94a3b8; text-transform: uppercase;">Party Allocation</td>
              <td style="padding: 8px 0; font-size: 13px; font-weight: 700; color: #FFD700; text-align: right;">${guests} VIP ${guests === 1 ? 'Guest' : 'Guests'}</td>
            </tr>
            <tr style="border-bottom: 1px solid rgba(255,255,255,0.06);">
              <td style="padding: 8px 0; font-size: 12px; color: #94a3b8; text-transform: uppercase;">Date &amp; GP Time Slot</td>
              <td style="padding: 8px 0; font-size: 13px; font-weight: 700; color: #ffffff; text-align: right; font-family: monospace;">${dateStr} @ ${timeStr}</td>
            </tr>
            <tr style="border-bottom: 1px solid rgba(255,255,255,0.06);">
              <td style="padding: 8px 0; font-size: 12px; color: #94a3b8; text-transform: uppercase;">Seating Location</td>
              <td style="padding: 8px 0; font-size: 13px; font-weight: 700; color: #ffffff; text-align: right;">${seating}</td>
            </tr>
            <tr style="border-bottom: 1px solid rgba(255,255,255,0.06);">
              <td style="padding: 8px 0; font-size: 12px; color: #94a3b8; text-transform: uppercase;">Occasion Spec</td>
              <td style="padding: 8px 0; font-size: 13px; font-weight: 700; color: #ffffff; text-align: right;">${occasion}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; font-size: 12px; color: #94a3b8; text-transform: uppercase;">Special Requests</td>
              <td style="padding: 8px 0; font-size: 12px; font-style: italic; color: #cbd5e1; text-align: right;">${requests}</td>
            </tr>
          </table>
        </div>

        <!-- Personal Maître D' Note -->
        <div class="maitre-message">
          <div class="maitre-title">Direct Note from Maître D' Alessandro Rossi:</div>
          <div class="maitre-body">
            "We are preparing your table with our signature hospitality. If you wish to pre-order our 45-Day Dry-Aged Tomahawk or reserve private cellar champagne, reply directly to this telemetry channel or open our live discussion HUD anytime."
          </div>
        </div>

        <!-- Action Button -->
        <div style="text-align: center; margin: 32px 0 16px;">
          <a href="${siteBaseUrl}/restaurant" class="btn-action">
            VIEW LIVE RESERVATION &amp; DISCUSS
          </a>
        </div>

        <p style="font-size: 12px; color: #64748b; text-align: center; margin-top: 16px;">
          You can modify your party size, time slot, or special requests at any time before race session start.
        </p>
      </div>

      <!-- Footer -->
      <div class="footer">
        <p style="margin: 0 0 8px; color: #94a3b8; font-weight: 700;">F1xRESTAURANT GRAND PRIX BISTRO</p>
        <p style="margin: 0 0 8px;">Pit Lane 01 • Circuit de Monaco • Monte Carlo, MC 98000</p>
        <p style="margin: 0; font-size: 10px; color: #475569;">
          Dispatched via APEX Telemetry Secure Relay • Reference Code #${dispatchId}
        </p>
      </div>

    </div>
  </div>
</body>
</html>
`;

  const text = `
F1xRESTAURANT & PADDOCK HOSPITALITY
====================================
VIP Table Confirmation & Concierge Telemetry

Buonasera, Driver ${payload.recipientName}!

${isBooking 
  ? `Your VIP Table Reservation at F1xRestaurant Paddock has been confirmed.` 
  : `Thank you for contacting F1xRestaurant VIP Hospitality.`}

TELEMETRY SPEC:
- Reference Code: #${dispatchId}
- Guest: ${payload.recipientName} (${payload.recipientEmail})
- Party Size: ${guests} Guests
- Date & Time: ${dateStr} @ ${timeStr}
- Seating Area: ${seating}
- Occasion: ${occasion}
- Notes: ${requests}

NOTE FROM MAÎTRE D' ALESSANDRO ROSSI:
"We are preparing your table with our signature hospitality. If you have custom dietary needs or wish to pre-order our Dry-Aged Tomahawk, discuss with us via the live portal."

Manage your booking: ${siteBaseUrl}/restaurant
`;

  return {
    subject,
    html,
    text,
    previewSnippet,
    senderName,
    senderEmail,
    dispatchId
  };
}

function generateCoffeeEmail(
  payload: PersonalizedEmailPayload, 
  dispatchId: string, 
  firstName: string
): GeneratedEmailResult {
  const siteBaseUrl = getCanonicalSiteUrl();
  const blendName = payload.customDetails?.blendName || 'Grand Prix Custom Fuel V10';
  const roastLevel = payload.customDetails?.roastLevel || 'High-Octane French Dark Roast';
  const caffeine = payload.customDetails?.caffeineScore || '195mg / 100ml [Apex Yield]';
  const notes = payload.customDetails?.flavorNotes?.join(', ') || 'Smoked Vanilla, Dark Cocoa, Burnt Caramel, Roasted Hazelnut';
  const userMsg = payload.userMessage || payload.customDetails?.specialRequests || 'General Roasting & Telemetry Inquiry';

  const defaultSubject = `⚡ APEX Fueling Telemetry: Custom Formula for Driver ${payload.recipientName} [${dispatchId}]`;
  const subject = payload.subject || defaultSubject;
  const senderName = "Chief Race Engineer Marcus Vance";
  const senderEmail = "race-engineer@apexbrews.com";

  const previewSnippet = `Your custom coffee roast profile [${blendName}] has cleared wind-tunnel extraction. Telemetry calibration inside.`;

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${subject}</title>
  <style>
    body { margin: 0; padding: 0; background-color: #06070a; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #ffffff; }
    .container { max-width: 640px; margin: 0 auto; background-color: #0c0f17; border: 1px solid #1a2233; border-radius: 12px; overflow: hidden; }
    .header { background: linear-gradient(135deg, #021622 0%, #06070a 100%); padding: 32px 28px; text-align: center; border-bottom: 2px solid #00F0FF; }
    .brand-badge { display: inline-block; background-color: #00F0FF; color: #06070a; font-size: 11px; font-weight: 900; letter-spacing: 3px; padding: 4px 12px; border-radius: 4px; text-transform: uppercase; margin-bottom: 12px; }
    .brand-title { font-size: 26px; font-weight: 900; letter-spacing: 2px; color: #ffffff; margin: 0; text-transform: uppercase; font-style: italic; }
    .brand-sub { font-size: 11px; letter-spacing: 4px; color: #38bdf8; margin-top: 6px; text-transform: uppercase; }
    .body { padding: 32px 28px; }
    .salutation { font-size: 20px; font-weight: 800; color: #ffffff; margin-bottom: 16px; letter-spacing: 0.5px; }
    .intro-text { font-size: 15px; line-height: 1.6; color: #cbd5e1; margin-bottom: 24px; }
    .telemetry-card { background: rgba(0, 240, 255, 0.03); border: 1px solid rgba(0, 240, 255, 0.3); border-radius: 8px; padding: 20px; margin-bottom: 28px; }
    .telemetry-tag { font-size: 10px; font-weight: 800; letter-spacing: 2px; color: #00F0FF; text-transform: uppercase; margin-bottom: 12px; display: block; }
    .engineer-message { background: #0e1626; border-left: 3px solid #00F0FF; padding: 16px 20px; border-radius: 0 8px 8px 0; margin-bottom: 28px; }
    .engineer-title { font-size: 11px; font-weight: 800; letter-spacing: 2px; color: #00F0FF; text-transform: uppercase; margin-bottom: 6px; }
    .engineer-body { font-size: 14px; line-height: 1.5; color: #e2e8f0; font-style: italic; }
    .btn-action { display: inline-block; background-color: #00F0FF; color: #06070a; font-size: 13px; font-weight: 900; letter-spacing: 2px; text-transform: uppercase; text-decoration: none; padding: 14px 28px; border-radius: 6px; box-shadow: 0 4px 20px rgba(0, 240, 255, 0.4); margin: 8px 0; }
    .footer { background-color: #06070a; padding: 24px 28px; text-align: center; border-top: 1px solid #171b24; font-size: 11px; color: #64748b; line-height: 1.6; }
  </style>
</head>
<body>
  <div style="padding: 20px 10px;">
    <div class="container">
      
      <!-- Top Cyan Racing Accent -->
      <div style="height: 4px; background: linear-gradient(90deg, #00F0FF, #E10600, #00F0FF);"></div>

      <!-- Header -->
      <div class="header">
        <div class="brand-badge">RACE ENGINEER ROASTING LAB</div>
        <h1 class="brand-title">APEX BREWS FUELING</h1>
        <div class="brand-sub">TELEMETRY COFFEE • AERODYNAMIC EXTRACTION</div>
      </div>

      <!-- Content -->
      <div class="body">
        <div class="salutation">Attention Driver ${payload.recipientName},</div>
        
        <p class="intro-text">
          Telemetry uplink acknowledged. The <strong>APEX Race Engineering Lab</strong> has locked in your custom coffee formulation and logged your fuel specs into our Silverstone roasting grid.
        </p>

        <!-- Coffee Telemetry Card -->
        <div class="telemetry-card">
          <span class="telemetry-tag">FORMULATION TELEMETRY CODE #${dispatchId}</span>
          
          <table style="width: 100%; border-collapse: collapse;">
            <tr style="border-bottom: 1px solid rgba(255,255,255,0.06);">
              <td style="padding: 8px 0; font-size: 12px; color: #94a3b8; text-transform: uppercase;">Driver Assigned</td>
              <td style="padding: 8px 0; font-size: 13px; font-weight: 700; color: #ffffff; text-align: right;">${payload.recipientName} (${payload.recipientEmail})</td>
            </tr>
            <tr style="border-bottom: 1px solid rgba(255,255,255,0.06);">
              <td style="padding: 8px 0; font-size: 12px; color: #94a3b8; text-transform: uppercase;">Fuel Spec Formula</td>
              <td style="padding: 8px 0; font-size: 13px; font-weight: 700; color: #00F0FF; text-align: right;">${blendName}</td>
            </tr>
            <tr style="border-bottom: 1px solid rgba(255,255,255,0.06);">
              <td style="padding: 8px 0; font-size: 12px; color: #94a3b8; text-transform: uppercase;">Thermal Roast Degree</td>
              <td style="padding: 8px 0; font-size: 13px; font-weight: 700; color: #ffffff; text-align: right;">${roastLevel}</td>
            </tr>
            <tr style="border-bottom: 1px solid rgba(255,255,255,0.06);">
              <td style="padding: 8px 0; font-size: 12px; color: #94a3b8; text-transform: uppercase;">Caffeine Output Yield</td>
              <td style="padding: 8px 0; font-size: 13px; font-weight: 700; color: #22c55e; text-align: right; font-family: monospace;">${caffeine}</td>
            </tr>
            <tr style="border-bottom: 1px solid rgba(255,255,255,0.06);">
              <td style="padding: 8px 0; font-size: 12px; color: #94a3b8; text-transform: uppercase;">Aromatic Flavor Spectrum</td>
              <td style="padding: 8px 0; font-size: 13px; font-weight: 700; color: #ffffff; text-align: right;">${notes}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; font-size: 12px; color: #94a3b8; text-transform: uppercase;">Driver Inquiry / Notes</td>
              <td style="padding: 8px 0; font-size: 12px; font-style: italic; color: #cbd5e1; text-align: right;">${userMsg}</td>
            </tr>
          </table>
        </div>

        <!-- Personal Race Engineer Note -->
        <div class="engineer-message">
          <div class="engineer-title">Chief Race Engineer Marcus Vance Transmission:</div>
          <div class="engineer-body">
            "Your fuel formulation is calculated for optimal reaction times and sustained cognitive focus. Batch roasting commences at Silverstone at 06:00 UTC under nitro-flushed climate control."
          </div>
        </div>

        <!-- Action Button -->
        <div style="text-align: center; margin: 32px 0 16px;">
          <a href="${siteBaseUrl}/menu" class="btn-action">
            OPEN ROASTERY MENU
          </a>
        </div>

        <p style="font-size: 12px; color: #64748b; text-align: center; margin-top: 16px;">
          To calibrate grind size, water ratio, or bean origin blend ratios, visit your pit stop cockpit anytime.
        </p>
      </div>

      <!-- Footer -->
      <div class="footer">
        <p style="margin: 0 0 8px; color: #94a3b8; font-weight: 700;">APEX BREWS COFFEE ROASTING &amp; LABS</p>
        <p style="margin: 0 0 8px;">Silverstone Innovation Sector • Northamptonshire, UK</p>
        <p style="margin: 0; font-size: 10px; color: #475569;">
          Dispatched via APEX Telemetry Secure Relay • Reference Code #${dispatchId}
        </p>
      </div>

    </div>
  </div>
</body>
</html>
`;

  const text = `
APEX BREWS FUELING & ROASTING LAB
==================================
Race Engineer Custom Formulation Telemetry

Attention Driver ${payload.recipientName},

Your custom coffee roast profile has been verified and registered in our Silverstone roasting grid.

FORMULATION SPEC:
- Reference Code: #${dispatchId}
- Driver: ${payload.recipientName} (${payload.recipientEmail})
- Fuel Spec: ${blendName}
- Roast Degree: ${roastLevel}
- Caffeine Yield: ${caffeine}
- Flavor Notes: ${notes}
- Driver Inquiry: ${userMsg}

NOTE FROM CHIEF RACE ENGINEER MARCUS VANCE:
"Your fuel formulation is calculated for peak focus and maximum lap time consistency. Roast batching commences under nitro-flushed climate control."

Manage your formula: ${siteBaseUrl}/menu
`;

  return {
    subject,
    html,
    text,
    previewSnippet,
    senderName,
    senderEmail,
    dispatchId
  };
}
