import {
  Html,
  Head,
  Preview,
  Body,
  Container,
  Section,
  Text,
  Heading,
  Button,
} from "@react-email/components";
import * as React from "react";

interface ShippingUpdateEmailProps {
  customerName: string;
  orderNumber: string;
  carrier: string;
  trackingNumber: string;
  trackingLink: string;
  estimatedDelivery?: string;
}

export default function ShippingUpdateEmail({
  customerName = "Customer",
  orderNumber = "ORD-000000",
  carrier = "Carrier",
  trackingNumber = "TRACK000000",
  trackingLink = "https://example.com/track",
  estimatedDelivery,
}: ShippingUpdateEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>Your order {orderNumber} has been shipped! 📦</Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={heading}>Your Order Has Shipped! 📦</Heading>
          <Text style={text}>Hi {customerName},</Text>
          <Text style={text}>
            Great news! Your order <strong>{orderNumber}</strong> has been
            shipped and is on its way to you.
          </Text>

          <Section style={section}>
            <Text style={detailText}>
              <strong>Carrier:</strong> {carrier}
            </Text>
            <Text style={detailText}>
              <strong>Tracking Number:</strong> {trackingNumber}
            </Text>
            {estimatedDelivery && (
              <Text style={detailText}>
                <strong>Estimated Delivery:</strong> {estimatedDelivery}
              </Text>
            )}
          </Section>

          <Section style={buttonContainer}>
            <Button style={button} href={trackingLink}>
              Track Your Package
            </Button>
          </Section>

          <Text style={footer}>
            If you have any questions about your delivery, please don't hesitate
            to contact our support team.
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

const main = {
  backgroundColor: "#f6f9fc",
  fontFamily:
    '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
};

const container = {
  backgroundColor: "#ffffff",
  margin: "0 auto",
  padding: "40px 20px",
  maxWidth: "600px",
  borderRadius: "8px",
};

const heading = {
  fontSize: "24px",
  fontWeight: "bold" as const,
  textAlign: "center" as const,
  color: "#1a1a1a",
};

const text = {
  fontSize: "14px",
  lineHeight: "24px",
  color: "#4a4a4a",
};

const section = {
  padding: "20px",
  backgroundColor: "#f9fafb",
  borderRadius: "8px",
  marginTop: "16px",
  marginBottom: "16px",
};

const detailText = {
  fontSize: "14px",
  color: "#4a4a4a",
  margin: "8px 0",
};

const buttonContainer = {
  textAlign: "center" as const,
  margin: "24px 0",
};

const button = {
  backgroundColor: "#2563eb",
  color: "#ffffff",
  fontSize: "14px",
  fontWeight: "600" as const,
  textDecoration: "none",
  textAlign: "center" as const,
  padding: "12px 24px",
  borderRadius: "6px",
};

const footer = {
  fontSize: "12px",
  color: "#9ca3af",
  textAlign: "center" as const,
  marginTop: "32px",
};
