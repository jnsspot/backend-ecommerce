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

interface SellerNewOrderEmailProps {
  sellerName: string;
  orderNumber: string;
  customerName: string;
  items: OrderItem[];
  total: number;
  orderDate: string;
}

export default function SellerNewOrderEmail({
  sellerName = "Seller",
  orderNumber = "ORD-000000",
  customerName = "Customer",
  items = [],
  total = 0,
  orderDate = new Date().toISOString(),
}: SellerNewOrderEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>New order {orderNumber} received!</Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={heading}>New Order Received! 🛒</Heading>
          <Text style={text}>Hi {sellerName},</Text>
          <Text style={text}>
            You have a new order <strong>{orderNumber}</strong> from{" "}
            <strong>{customerName}</strong> placed on{" "}
            {new Date(orderDate).toLocaleDateString()}.
          </Text>

          <Section style={section}>
            <Heading as="h3" style={subheading}>
              Order Items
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
                <Text style={totalText}>Total</Text>
              </Column>
              <Column align="right">
                <Text style={totalText}>${total.toFixed(2)}</Text>
              </Column>
            </Row>
          </Section>

          <Text style={text}>
            Please confirm and process this order as soon as possible.
          </Text>

          <Text style={footer}>
            Log in to your seller dashboard to manage this order.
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

const footer = {
  fontSize: "12px",
  color: "#9ca3af",
  textAlign: "center" as const,
  marginTop: "32px",
};
