import fetch from "node-fetch";

/**
 * Send an email via Brevo API
 */
export const sendMail = async (to, subject, text) => {
  try {
    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "accept": "application/json",
        "api-key": process.env.BREVO_API_KEY, // store in Render env
        "content-type": "application/json",
      },
      body: JSON.stringify({
        sender: { name: "BUSLOK", email: process.env.BREVO_SENDER },
        to: [{ email: to }],
        subject,
        textContent: text,
      }),
    });

    const data = await response.json();
    console.log("Email sent:", data);
    return data;
  } catch (error) {
    console.error("Error sending email:", error);
    throw new Error("Unable to send email");
  }
};
