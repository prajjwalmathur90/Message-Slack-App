import { Worker } from "bullmq";

import { REDIS_HOST, REDIS_PORT } from "../config/env.js";
import mailer from "../config/mail.config.js";

const mailWorker = new Worker(
  "mailQueue",
  async (job) => {
    const emailData = job.data;

    if (!emailData?.to) {
      throw new Error(`Mail job ${job.id} is missing recipient email data`);
    }

    console.log(`Processing email job ${job.id} for ${emailData.to}`);

    const response = await mailer.sendMail(emailData);
    console.log(
      `Email sent successfully to ${emailData.to} (messageId: ${response.messageId})`,
    );
    return { messageId: response.messageId, accepted: response.accepted };
  },
  {
    connection: {
      host: REDIS_HOST,
      port: REDIS_PORT,
      maxRetriesPerRequest: null,
    },
  },
);

mailWorker.on("failed", (job, err) => {
  console.error(`Mail job ${job?.id} failed:`, err?.message || err);
});

export default mailWorker;
