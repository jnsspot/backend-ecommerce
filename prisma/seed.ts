import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  // Admin user
  const admin = await prisma.user.upsert({
    where: { email: "admin@example.com" },
    update: {},
    create: {
      email: "admin@example.com",
      name: "Admin",
      password: await bcrypt.hash("password123", 10),
      role: "ADMIN",
      emailVerified: new Date(),
    },
  });

  // Seller user
  const seller = await prisma.user.upsert({
    where: { email: "seller@example.com" },
    update: {},
    create: {
      email: "seller@example.com",
      name: "Test Seller",
      password: await bcrypt.hash("password123", 10),
      role: "SELLER",
      emailVerified: new Date(),
    },
  });

  // Category
  const category = await prisma.category.upsert({
    where: { slug: "electronics" },
    update: {},
    create: {
      name: "Electronics",
      slug: "electronics",
    },
  });

  // Product (upsert instead of create + add images field)
  const product = await prisma.product.upsert({
    where: { slug: "sample-laptop" },
    update: {},
    create: {
      name: "Sample Laptop",
      slug: "sample-laptop",
      description: "A great laptop",
      price: 999.99,
      images: [],           // required field - was missing
      categoryId: category.id,
      sellerId: seller.id,
    },
  });

  // Inventory (required for stock - was missing entirely)
  await prisma.inventory.upsert({
    where: { productId: product.id },
    update: {},
    create: {
      productId: product.id,
      quantity: 50,
      sku: "LAPTOP-001",
    },
  });

  console.log("Seeded successfully");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());