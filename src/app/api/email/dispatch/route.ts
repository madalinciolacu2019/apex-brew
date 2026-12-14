import { NextRequest, NextResponse } from 'next/server';
import { Resend } from 'resend';
import { generatePersonalizedEmail, PersonalizedEmailPayload } from '@/lib/personalizedEmails';

export async function POST(req: NextRequest) {
  try {
    const body: PersonalizedEmailPayload & { customApiKey?: string } = await req.json();

    if (!body.recipientEmail || !body.recipientEmail.includes('@')) {
      return NextResponse.json(
        { success: false, error: 'Valid recipient email address is required.' },
        { status: 400 }
      );
    }

    if (!body.recipientName || body.recipientName.trim().length === 0) {
      body.recipientName = 'VIP Driver';
    }

    if (!body.brand) {
      body.brand = 'restaurant';
    }

    // Generate high-performance personalized email
    const emailResult = generatePersonalizedEmail(body);

    let sentViaSmtp = false;
    let resendMessageId = null;
    let smtpError = null;

    const apiKey = body.customApiKey || process.env.RESEND_API_KEY;

    if (apiKey && !apiKey.includes('dummy') && !apiKey.includes('placeholder')) {
      try {
        const client = new Resend(apiKey);
        const customFrom = process.env.RESEND_FROM_EMAIL;
        
        // Attempt 1: Custom from or default onboarding@resend.dev
        try {
          const fromAddress = customFrom || (body.brand === 'restaurant'
            ? 'F1xRestaurant VIP <onboarding@resend.dev>'
            : 'APEX Race Engineer <onboarding@resend.dev>');

          const resendRes = await client.emails.send({
            from: fromAddress,
            to: body.recipientEmail,
            subject: emailResult.subject,
            html: emailResult.html,
            text: emailResult.text,
          });

          if (resendRes.error) {
            throw new Error(resendRes.error.message || 'Resend delivery error');
          }

          sentViaSmtp = true;
          resendMessageId = resendRes.data?.id || null;
        } catch (initialErr: any) {
          // Attempt 2: Fallback to standard onboarding@resend.dev
          const fallbackRes = await client.emails.send({
            from: 'APEX F1 Hospitality <onboarding@resend.dev>',
            to: body.recipientEmail,
            subject: emailResult.subject,
            html: emailResult.html,
            text: emailResult.text,
          });

          if (fallbackRes.error) {
            throw new Error(fallbackRes.error.message || 'Resend fallback error');
          }

          sentViaSmtp = true;
          resendMessageId = fallbackRes.data?.id || null;
        }
      } catch (err: any) {
        smtpError = err?.message || 'SMTP delivery failed';
        console.warn('Resend SMTP delivery note:', smtpError);
      }
    }

    const timestamp = new Date().toISOString();

    return NextResponse.json({
      success: true,
      dispatchId: emailResult.dispatchId,
      brand: body.brand,
      recipientName: body.recipientName,
      recipientEmail: body.recipientEmail,
      subject: emailResult.subject,
      html: emailResult.html,
      text: emailResult.text,
      previewSnippet: emailResult.previewSnippet,
      senderName: emailResult.senderName,
      senderEmail: emailResult.senderEmail,
      sentViaSmtp,
      resendMessageId,
      smtpError,
      timestamp,
      message: sentViaSmtp 
        ? `Personalized email successfully dispatched to ${body.recipientEmail} via Resend SMTP!`
        : `Personalized ${body.brand === 'restaurant' ? 'F1xRestaurant' : 'APEX Coffee'} dispatch generated and rendered successfully in your live Telemetry Inbox!`
    });
  } catch (error: any) {
    console.error('Email dispatch error:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to dispatch personalized email.' },
      { status: 500 }
    );
  }
}
