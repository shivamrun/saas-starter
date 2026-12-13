import { env } from "@/lib/utils/env";
import { render } from "@react-email/components";
import type { ReactElement } from "react";
import { Resend } from "resend";
import PasswordChangedAck from "./templates/auth--password-changed-ack";
import PasswordResetRequest from "./templates/auth--password-reset-request";
import { appSeo } from "@/lib/utils/seo";
import { EmailChangeApprovalRequest } from "./templates/verification--email-change-approval-request";
import { EmailVerifiedNotification } from "./templates/verification--email-verified-notification";
import EmailVerification from "./templates/verification--email-verification";
import { sendViaSequenzy } from "./sequenzy";

import type { CreateEmailResponse } from "resend";

let resendClient: Resend | undefined;
const DEFAULT_EMAIL_ADDRESS = `${appSeo.name} <no-reply@mail.${env.DOMAIN_NAME}>`;

function getResendClient(): Resend {
  if (!resendClient) {
    resendClient = new Resend(env.RESEND_API_KEY);
  }
  return resendClient;
}

function shouldUseSequenzy(): boolean {
  if (env.EMAIL_PROVIDER === "sequenzy") return true;
  if (env.EMAIL_PROVIDER === "resend") return false;
  return Boolean(env.SEQUENZY_API_KEY && !env.RESEND_API_KEY);
}

async function sendTransactional({
  to,
  subject,
  react,
}: {
  to: string;
  subject: string;
  react: ReactElement;
}): Promise<CreateEmailResponse> {
  if (shouldUseSequenzy()) {
    if (!env.SEQUENZY_API_KEY) {
      throw new Error("SEQUENZY_API_KEY is required when EMAIL_PROVIDER=sequenzy");
    }
    const html = await render(react);
    const { emailSendId } = await sendViaSequenzy(
      {
        from: env.SEQUENZY_FROM ?? DEFAULT_EMAIL_ADDRESS,
        to,
        subject,
        html,
      },
      {
        apiKey: env.SEQUENZY_API_KEY,
        apiUrl: env.SEQUENZY_API_URL,
      },
    );
    return {
      data: { id: emailSendId ?? "" },
      error: null,
      headers: null,
    };
  }

  return getResendClient().emails.send({
    from: DEFAULT_EMAIL_ADDRESS,
    to,
    subject,
    react,
  });
}

export const email = {
  emailVerification: {
    /**
     * Step 1 — send approval request to current email
     * @param to current email (where user is already receiving emails)
     * @param name user name
     * @param requestedEmail the new email address user wants to change to
     * @param approvalUrl link to approve the change (one-click)
     */
    requestEmailChangeApproval: async ({
      to,
      name,
      requestedEmail,
      approvalUrl,
    }: {
      to: string;
      name: string;
      requestedEmail: string;
      approvalUrl: string;
    }) => {
      return sendTransactional({
        to,
        subject: `Approve email change to ${requestedEmail}`,
        react: EmailChangeApprovalRequest({
          name,
          currentEmail: to,
          requestedEmail,
          approvalUrl,
        }),
      });
    },

    /**
     * Step 2 — send verification link to the new email
     * @param to new email
     * @param name user name
     * @param newEmail new email address
     * @param oldEmail previous email address (optional but useful in template)
     * @param verificationUrl link that verifies the new email address
     */
    sendVerificationToEmail: async ({
      to,
      name,
      newEmail,
      verificationUrl,
    }: {
      to: string;
      name: string;
      newEmail: string;
      oldEmail?: string;
      verificationUrl: string;
    }) => {
      return sendTransactional({
        to,
        subject: `Confirm your new email for ${appSeo.name}`,
        react: EmailVerification({
          email: newEmail,
          name,
          verificationUrl,
        }),
      });
    },

    /**
     * Step 3 — notify new email that verification succeeded
     * @param to new email
     * @param name user name
     * @param newEmail new email address
     * @param profileUrl optional profile/settings url to include
     */
    sendEmailVerifiedNotification: async ({
      to,
      name,
      newEmail,
      profileUrl,
    }: {
      to: string;
      name: string;
      newEmail: string;
      profileUrl?: string;
    }) => {
      return sendTransactional({
        to,
        subject: `Your email has been verified`,
        react: EmailVerifiedNotification({
          name,
          newEmail,
          profileUrl,
        }),
      });
    },
  },

  password: {
    /**
     * 1️⃣ Send a password reset link when user requests it
     * @param to Recipient email
     * @param name Recipient name
     * @param resetUrl Password reset link
     */
    passwordResetRequest: async ({
      to,
      name,
      resetUrl,
    }: {
      to: string;
      name: string;
      resetUrl: string;
    }) => {
      return sendTransactional({
        to,
        subject: `Reset Your Password for ${appSeo.name}`,
        react: PasswordResetRequest({ name, resetUrl }),
      });
    },

    /**
     * 2️⃣ Acknowledge password change
     * Send this after a successful password reset or manual change
     * @param to Recipient email
     * @param name Recipient name
     */
    passwordChangedAck: async ({ to, name }: { to: string; name: string }) => {
      return sendTransactional({
        to,
        subject: "Your Password Has Been Changed",
        react: PasswordChangedAck({ name }),
      });
    },
  },
};

// ----------------------- HELPERS ----------------------- //

export async function safeSend(
  fn: () => Promise<CreateEmailResponse>,
): Promise<CreateEmailResponse> {
  try {
    return await fn();
  } catch (err) {
    const e = err as { message?: string; statusCode?: number };

    const result: CreateEmailResponse = {
      data: null,
      error: {
        message: e.message ?? "Unknown error from email provider",
        statusCode: e.statusCode ?? null,
        name: "internal_server_error",
      },
      headers: null,
    };

    return result;
  }
}
