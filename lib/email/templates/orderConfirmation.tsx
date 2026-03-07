import {
  Html,
  Head,
  Preview,
  Body,
  Container,
  Section,
  Text,
  Heading,
  Hr,
  Row,
  Column,
} from "@react-email/components";
import * as React from "react";

interface OrderItem {
  name: string;
  quantity: number;
  price: number;
}

interface OrderConfirmationEmailProps {
  customerName: string;
  orderNumber: string;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  shippingFee: number;
  total: number;
  trackingLink?: string;
}

export default function OrderConfirmationEmail({
  customerName = "Customer",
  orderNumber = "ORD-000000",
  items = [],
  subtotal = 0,
  discount = 0,
  shippingFee = 0,
  total = 0,
  trackingLink,
}: OrderConfirmationEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>Your order {orderNumber} has been confirmed!</Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={heading}>Order Confirmed 🎉</Heading>
          <Text style={text}>Hi {customerName},</Text>
          <Text style={text}>
            Thank you for your order! We've received your order{" "}
            <strong>{orderNumber}</strong> and it's being processed.
          </Text>

          <Section style={section}>
            <Heading as="h3" style={subheading}>
              Order Summary
            </Heading>
            {items.map((item, i) => (
              <Row key={i} style={itemRow}>
                <Column>
                  <Text style={itemText}>
                    {item.name} x{item.quantity}
                  </Text>
                </Column>
                <Column align="right">
                  <Text style={itemText}>
                    ${(item.price * item.quantity).toFixed(2)}
                  </Text>
                </Column>
              </Row>
            ))}
            <Hr style={hr} />
            <Row>
              <Column>
                <Text style={itemText}>Subtotal</Text>
              </Column>
              <Column align="right">
                <Text style={itemText}>${subtotal.toFixed(2)}</Text>
              </Column>
            </Row>
            {discount > 0 && (
              <Row>
                <Column>
                  <Text style={itemText}>Discount</Text>
                </Column>
                <Column align="right">
                  <Text style={{ ...itemText, color: "#16a34a" }}>
                    -${discount.toFixed(2)}
                  </Text>
                </Column>
              </Row>
            )}
            <Row>
              <Column>
                <Text style={itemText}>Shipping</Text>
              </Column>
              <Column align="right">
                <Text style={itemText}>${shippingFee.toFixed(2)}</Text>
              </Column>
            </Row>
            <Hr style={hr} />
            <Row>
              <Column>
                <Text style={totalText}>Total</Text>
              </Column>
              <Column align="right">
                <Text style={totalText}>${total.toFixed(2)}</Text>
              </Column>
            </Row>
          </Section>

          {trackingLink && (
            <Text style={text}>
              Track your order:{" "}
              <a href={trackingLink} style={link}>
                {trackingLink}
              </a>
            </Text>
          )}

          <Text style={footer}>
            If you have any questions, reply to this email or contact our
            support team.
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

const subheading = {
  fontSize: "18px",
  fontWeight: "600" as const,
  color: "#1a1a1a",
  marginBottom: "16px",
};

const text = {
  fontSize: "14px",
  lineHeight: "24px",
  color: "#4a4a4a",
};

const section = {
  padding: "24px",
  backgroundColor: "#f9fafb",
  borderRadius: "8px",
  marginTop: "16px",
  marginBottom: "16px",
};

const itemRow = {
  marginBottom: "8px",
};

const itemText = {
  fontSize: "14px",
  color: "#4a4a4a",
  margin: "4px 0",
};

const totalText = {
  fontSize: "16px",
  fontWeight: "bold" as const,
  color: "#1a1a1a",
  margin: "4px 0",
};

const hr = {
  borderColor: "#e5e7eb",
  margin: "12px 0",
};

const link = {
  color: "#2563eb",
  textDecoration: "underline",
};

const footer = {
  fontSize: "12px",
  color: "#9ca3af",
  textAlign: "center" as const,
  marginTop: "32px",
};
