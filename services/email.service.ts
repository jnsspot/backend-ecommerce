// import { resend } from "@/lib/email/mailer";
// import { logger } from "@/lib/logger";

// const FROM_EMAIL = process.env.RESEND_FROM_EMAIL || "noreply@yourdomain.com";

// interface OrderEmailData {
//   orderId: string;
//   customerName: string;
//   customerEmail: string;
//   items: Array<{
//     name: string;
//     quantity: number;
//     unitPrice: number;
//     total: number;
//   }>;
//   subtotal: number;
//   discount: number;
//   shippingFee: number;
//   total: number;
// }

// interface UserEmailData {
//   email: string;
//   name: string;
// }

// export class EmailService {
//   async sendOrderConfirmation(data: OrderEmailData): Promise<void> {
//     try {
//       await resend.emails.send({
//         from: FROM_EMAIL,
//         to: data.customerEmail,
//         subject: `Order Confirmed — #${data.orderId.slice(-8).toUpperCase()}`,
//         html: `
//           <h1>Order Confirmed!</h1>
//           <p>Hi ${data.customerName},</p>
//           <p>Your order <strong>#${data.orderId.slice(-8).toUpperCase()}</strong> has been confirmed.</p>
//           <h2>Order Summary</h2>
//           <table border="1" cellpadding="8" cellspacing="0">
//             <thead>
//               <tr><th>Item</th><th>Qty</th><th>Price</th><th>Total</th></tr>
//             </thead>
//             <tbody>
//               ${data.items
//                 .map(
//                   (item) =>
//                     `<tr><td>${item.name}</td><td>${item.quantity}</td><td>$${item.unitPrice.toFixed(2)}</td><td>$${item.total.toFixed(2)}</td></tr>`
//                 )
//                 .join("")}
//             </tbody>
//           </table>
//           <p>Subtotal: $${data.subtotal.toFixed(2)}</p>
//           ${data.discount > 0 ? `<p>Discount: -$${data.discount.toFixed(2)}</p>` : ""}
//           <p>Shipping: $${data.shippingFee.toFixed(2)}</p>
//           <p><strong>Total: $${data.total.toFixed(2)}</strong></p>
//         `,
//       });
//       logger.info({ orderId: data.orderId }, "Order confirmation email sent");
//     } catch (error) {
//       logger.error(error, "Failed to send order confirmation email");
//     }
//   }

//   async sendEmailVerification(
//     user: UserEmailData,
//     token: string
//   ): Promise<void> {
//     const verifyUrl = `${process.env.APP_BASE_URL}/api/auth/verify-email?token=${token}`;
//     try {
//       await resend.emails.send({
//         from: FROM_EMAIL,
//         to: user.email,
//         subject: "Verify your email address",
//         html: `
//           <h1>Verify Your Email</h1>
//           <p>Hi ${user.name},</p>
//           <p>Click the link below to verify your email address:</p>
//           <a href="${verifyUrl}" style="display:inline-block;padding:12px 24px;background:#0070f3;color:#fff;text-decoration:none;border-radius:6px;">
//             Verify Email
//           </a>
//           <p>This link expires in 24 hours.</p>
//           <p>If you didn't create an account, you can safely ignore this email.</p>
//         `,
//       });
//       logger.info({ email: user.email }, "Verification email sent");
//     } catch (error) {
//       logger.error(error, "Failed to send verification email");
//     }
//   }

//   async sendPasswordReset(user: UserEmailData, token: string): Promise<void> {
//     const resetUrl = `${process.env.APP_BASE_URL}/auth/reset-password?token=${token}`;
//     try {
//       await resend.emails.send({
//         from: FROM_EMAIL,
//         to: user.email,
//         subject: "Reset your password",
//         html: `
//           <h1>Reset Your Password</h1>
//           <p>Hi ${user.name},</p>
//           <p>Click the link below to reset your password:</p>
//           <a href="${resetUrl}" style="display:inline-block;padding:12px 24px;background:#0070f3;color:#fff;text-decoration:none;border-radius:6px;">
//             Reset Password
//           </a>
//           <p>This link expires in 1 hour.</p>
//           <p>If you didn't request this, you can safely ignore this email.</p>
//         `,
//       });
//       logger.info({ email: user.email }, "Password reset email sent");
//     } catch (error) {
//       logger.error(error, "Failed to send password reset email");
//     }
//   }

//   async sendShippingUpdate(
//     customerEmail: string,
//     customerName: string,
//     orderId: string,
//     trackingInfo: { carrier?: string; trackingNumber?: string; estimatedDelivery?: string }
//   ): Promise<void> {
//     try {
//       await resend.emails.send({
//         from: FROM_EMAIL,
//         to: customerEmail,
//         subject: `Shipping Update — Order #${orderId.slice(-8).toUpperCase()}`,
//         html: `
//           <h1>Your Order Has Shipped!</h1>
//           <p>Hi ${customerName},</p>
//           <p>Your order <strong>#${orderId.slice(-8).toUpperCase()}</strong> has been shipped.</p>
//           ${trackingInfo.carrier ? `<p>Carrier: ${trackingInfo.carrier}</p>` : ""}
//           ${trackingInfo.trackingNumber ? `<p>Tracking Number: ${trackingInfo.trackingNumber}</p>` : ""}
//           ${trackingInfo.estimatedDelivery ? `<p>Estimated Delivery: ${trackingInfo.estimatedDelivery}</p>` : ""}
//         `,
//       });
//       logger.info({ orderId }, "Shipping update email sent");
//     } catch (error) {
//       logger.error(error, "Failed to send shipping update email");
//     }
//   }

//   async sendSellerNewOrder(
//     sellerEmail: string,
//     sellerName: string,
//     orderId: string,
//     total: number
//   ): Promise<void> {
//     try {
//       await resend.emails.send({
//         from: FROM_EMAIL,
//         to: sellerEmail,
//         subject: `New Order Received — #${orderId.slice(-8).toUpperCase()}`,
//         html: `
//           <h1>New Order!</h1>
//           <p>Hi ${sellerName},</p>
//           <p>You have a new order <strong>#${orderId.slice(-8).toUpperCase()}</strong>.</p>
//           <p>Order Total: <strong>$${total.toFixed(2)}</strong></p>
//           <p>Please review and process this order.</p>
//         `,
//       });
//       logger.info({ orderId }, "Seller new order email sent");
//     } catch (error) {
//       logger.error(error, "Failed to send seller new order email");
//     }
//   }
// }



import { resend } from "@/lib/email/mailer";
import { logger } from "@/lib/logger";

const FROM_EMAIL = process.env.RESEND_FROM_EMAIL || "noreply@yourdomain.com";

interface OrderEmailData {
  orderId: string;
  customerName: string;
  customerEmail: string;
  items: Array<{
    name: string;
    quantity: number;
    unitPrice: number;
    total: number;
  }>;
  subtotal: number;
  discount: number;
  shippingFee: number;
  total: number;
}

interface UserEmailData {
  email: string;
  name: string;
}

export class EmailService {
  async sendOrderConfirmation(data: OrderEmailData): Promise<void> {
    try {
      if (!resend) {
        logger.warn("Email service disabled. Skipping order confirmation email.");
        return;
      }

      await resend.emails.send({
        from: FROM_EMAIL,
        to: data.customerEmail,
        subject: `Order Confirmed — #${data.orderId.slice(-8).toUpperCase()}`,
        html: `
          <h1>Order Confirmed!</h1>
          <p>Hi ${data.customerName},</p>
          <p>Your order <strong>#${data.orderId.slice(-8).toUpperCase()}</strong> has been confirmed.</p>

          <h2>Order Summary</h2>

          <table border="1" cellpadding="8" cellspacing="0">
            <thead>
              <tr>
                <th>Item</th>
                <th>Qty</th>
                <th>Price</th>
                <th>Total</th>
              </tr>
            </thead>

            <tbody>
              ${data.items
                .map(
                  (item) => `
                    <tr>
                      <td>${item.name}</td>
                      <td>${item.quantity}</td>
                      <td>$${item.unitPrice.toFixed(2)}</td>
                      <td>$${item.total.toFixed(2)}</td>
                    </tr>
                  `
                )
                .join("")}
            </tbody>
          </table>

          <p>Subtotal: $${data.subtotal.toFixed(2)}</p>
          ${data.discount > 0 ? `<p>Discount: -$${data.discount.toFixed(2)}</p>` : ""}
          <p>Shipping: $${data.shippingFee.toFixed(2)}</p>
          <p><strong>Total: $${data.total.toFixed(2)}</strong></p>
        `,
      });

      logger.info({ orderId: data.orderId }, "Order confirmation email sent");
    } catch (error) {
      logger.error(error, "Failed to send order confirmation email");
    }
  }

  async sendEmailVerification(
    user: UserEmailData,
    token: string
  ): Promise<void> {
    try {
      if (!resend) {
        logger.warn("Email service disabled. Skipping verification email.");
        return;
      }

      const verifyUrl = `${process.env.APP_BASE_URL}/api/auth/verify-email?token=${token}`;

      await resend.emails.send({
        from: FROM_EMAIL,
        to: user.email,
        subject: "Verify your email address",
        html: `
          <h1>Verify Your Email</h1>

          <p>Hi ${user.name},</p>

          <p>Click the link below to verify your email address:</p>

          <a href="${verifyUrl}"
             style="display:inline-block;padding:12px 24px;background:#0070f3;color:#fff;text-decoration:none;border-radius:6px;">
             Verify Email
          </a>

          <p>This link expires in 24 hours.</p>
          <p>If you didn't create an account, you can safely ignore this email.</p>
        `,
      });

      logger.info({ email: user.email }, "Verification email sent");
    } catch (error) {
      logger.error(error, "Failed to send verification email");
    }
  }

  async sendPasswordReset(user: UserEmailData, token: string): Promise<void> {
    try {
      if (!resend) {
        logger.warn("Email service disabled. Skipping password reset email.");
        return;
      }

      const resetUrl = `${process.env.APP_BASE_URL}/auth/reset-password?token=${token}`;

      await resend.emails.send({
        from: FROM_EMAIL,
        to: user.email,
        subject: "Reset your password",
        html: `
          <h1>Reset Your Password</h1>

          <p>Hi ${user.name},</p>

          <p>Click the link below to reset your password:</p>

          <a href="${resetUrl}"
             style="display:inline-block;padding:12px 24px;background:#0070f3;color:#fff;text-decoration:none;border-radius:6px;">
             Reset Password
          </a>

          <p>This link expires in 1 hour.</p>
          <p>If you didn't request this, you can safely ignore this email.</p>
        `,
      });

      logger.info({ email: user.email }, "Password reset email sent");
    } catch (error) {
      logger.error(error, "Failed to send password reset email");
    }
  }

  async sendShippingUpdate(
    customerEmail: string,
    customerName: string,
    orderId: string,
    trackingInfo: {
      carrier?: string;
      trackingNumber?: string;
      estimatedDelivery?: string;
    }
  ): Promise<void> {
    try {
      if (!resend) {
        logger.warn("Email service disabled. Skipping shipping update email.");
        return;
      }

      await resend.emails.send({
        from: FROM_EMAIL,
        to: customerEmail,
        subject: `Shipping Update — Order #${orderId.slice(-8).toUpperCase()}`,
        html: `
          <h1>Your Order Has Shipped!</h1>

          <p>Hi ${customerName},</p>

          <p>Your order <strong>#${orderId.slice(-8).toUpperCase()}</strong> has been shipped.</p>

          ${trackingInfo.carrier ? `<p>Carrier: ${trackingInfo.carrier}</p>` : ""}
          ${trackingInfo.trackingNumber ? `<p>Tracking Number: ${trackingInfo.trackingNumber}</p>` : ""}
          ${trackingInfo.estimatedDelivery ? `<p>Estimated Delivery: ${trackingInfo.estimatedDelivery}</p>` : ""}
        `,
      });

      logger.info({ orderId }, "Shipping update email sent");
    } catch (error) {
      logger.error(error, "Failed to send shipping update email");
    }
  }

  async sendSellerNewOrder(
    sellerEmail: string,
    sellerName: string,
    orderId: string,
    total: number
  ): Promise<void> {
    try {
      if (!resend) {
        logger.warn("Email service disabled. Skipping seller new order email.");
        return;
      }

      await resend.emails.send({
        from: FROM_EMAIL,
        to: sellerEmail,
        subject: `New Order Received — #${orderId.slice(-8).toUpperCase()}`,
        html: `
          <h1>New Order!</h1>

          <p>Hi ${sellerName},</p>

          <p>You have a new order <strong>#${orderId.slice(-8).toUpperCase()}</strong>.</p>

          <p>Order Total: <strong>$${total.toFixed(2)}</strong></p>

          <p>Please review and process this order.</p>
        `,
      });

      logger.info({ orderId }, "Seller new order email sent");
    } catch (error) {
      logger.error(error, "Failed to send seller new order email");
    }
  }
}