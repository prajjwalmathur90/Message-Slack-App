import { Worker } from "bullmq";

import { REDIS_HOST, REDIS_PORT } from "../config/env.js";
import mailer from "../config/mail.config.js";

new Worker(
  "mailQueue",
  async (job) => {
    const emailData = job.data;
    console.log("Processing email", emailData);

    try {
      const response = await mailer.sendMail(emailData);
      console.log("Email sent successfully", response);
    } catch (error) {
      console.log("Error sending mail", error);
    }
  },
  {
    connection: { host: REDIS_HOST, port: REDIS_PORT },
  },
);
