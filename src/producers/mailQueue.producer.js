import mailQueue from "../queues/mail.queue.js";
import "../processors/mail.processor.js";

export async function addEmailToMailQueue(emailData) {
  try {
    await mailQueue.add(emailData);
    console.log("Email added to the queue");
  } catch (error) {
    console.log(`Error adding data to mail-queue: ${error}`);
  }
}
