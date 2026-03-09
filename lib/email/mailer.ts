import { Resend } from "resend";

// export const resend = new Resend(process.env.RESEND_API_KEY);

export const resend = {
  emails: {
    send: async (_data: any) => {
      console.log("Email service disabled. Skipping email send.");
      return;
    },
  },
};