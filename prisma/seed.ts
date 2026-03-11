import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  // ── Roles ──
  const adminRole = await prisma.role.upsert({
    where: { name: "ADMIN" },
    update: {},
    create: { name: "ADMIN", description: "Platform administrator" },
  });

  const sellerRole = await prisma.role.upsert({
    where: { name: "SELLER" },
    update: {},
    create: { name: "SELLER", description: "Store owner / seller" },
  });

  const staffRole = await prisma.role.upsert({
    where: { name: "STAFF" },
    update: {},
    create: { name: "STAFF", description: "Store staff member" },
  });

  const customerRole = await prisma.role.upsert({
    where: { name: "CUSTOMER" },
    update: {},
    create: { name: "CUSTOMER", description: "Regular customer" },
  });

  // ── Tenant ──
  const tenant = await prisma.tenant.upsert({
    where: { slug: "demo-store" },
    update: {},
    create: {
      storeName: "Demo Store",
      slug: "demo-store",
      status: "ACTIVE",
    },
  });

  // ── Users ──
  const admin = await prisma.user.upsert({
    where: { email: "admin@example.com" },
    update: {},
    create: {
      email: "admin@example.com",
      firstName: "Admin",
      lastName: "User",
      passwordHash: await bcrypt.hash("password123", 10),
      tenantId: tenant.id,
      roleId: adminRole.id,
      isVerified: true,
    },
  });

  const seller = await prisma.user.upsert({
    where: { email: "seller@example.com" },
    update: {},
    create: {
      email: "seller@example.com",
      firstName: "Test",
      lastName: "Seller",
      passwordHash: await bcrypt.hash("password123", 10),
      tenantId: tenant.id,
      roleId: sellerRole.id,
      isVerified: true,
    },
  });

  // ── Category ──
  const category = await prisma.category.upsert({
    where: { tenantId_name: { tenantId: tenant.id, name: "Electronics" } },
    update: {},
    create: {
      tenantId: tenant.id,
      name: "Electronics",
    },
  });

  // ── Brand ──
  const brand = await prisma.brand.upsert({
    where: { tenantId_name: { tenantId: tenant.id, name: "Generic" } },
    update: {},
    create: {
      tenantId: tenant.id,
      name: "Generic",
      description: "Generic brand",
    },
  });

  // ── Product ──
  const product = await prisma.product.create({
    data: {
      tenantId: tenant.id,
      categoryId: category.id,
      brandId: brand.id,
      name: "Sample Laptop",
      description: "A great laptop",
      price: 999.99,
      status: "ACTIVE",
    },
  });

  // ── Product Image ──
  await prisma.productImage.create({
    data: {
      productId: product.id,
      imageUrl: "https://via.placeholder.com/600",
      isPrimary: true,
      displayOrder: 0,
    },
  });

  // ── Inventory (no variant) ──
  await prisma.inventory.create({
    data: {
      productId: product.id,
      stockQuantity: 50,
      reorderLevel: 5,
    },
  });

  // ── Shipping Method ──
  await prisma.shippingMethod.create({
    data: {
      tenantId: tenant.id,
      name: "Standard Shipping",
      description: "5-7 business days",
      price: 5.99,
      isActive: true,
    },
  });

  // ── Payment Method ──
  await prisma.paymentMethod.create({
    data: {
      tenantId: tenant.id,
      name: "PayPal",
      isActive: true,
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