import "../processors/mail.processor.js";

import mailQueue from "../queues/mail.queue.js";

export async function addEmailToMailQueue(emailData) {
  if (!emailData?.to) {
    console.warn("Skipping mail queue job: recipient email is missing");
    return;
  }

  try {
    await mailQueue.add("sendMail", emailData);
    console.log(`Email added to mail-queue for ${emailData.to}`);
  } catch (error) {
    console.error(`Error adding data to mail-queue: ${error}`);
  }
}
