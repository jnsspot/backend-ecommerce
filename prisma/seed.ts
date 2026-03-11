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
      store_name: "Demo Store",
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
      first_name: "Admin",
      last_name: "User",
      password_hash: await bcrypt.hash("password123", 10),
      tenant_id: tenant.id,
      role_id: adminRole.id,
      is_verified: true,
    },
  });

  const seller = await prisma.user.upsert({
    where: { email: "seller@example.com" },
    update: {},
    create: {
      email: "seller@example.com",
      first_name: "Test",
      last_name: "Seller",
      password_hash: await bcrypt.hash("password123", 10),
      tenant_id: tenant.id,
      role_id: sellerRole.id,
      is_verified: true,
    },
  });

  // ── Category ──
  const category = await prisma.category.upsert({
    where: { tenant_id_name: { tenant_id: tenant.id, name: "Electronics" } },
    update: {},
    create: {
      tenant_id: tenant.id,
      name: "Electronics",
    },
  });

  // ── Brand ──
  const brand = await prisma.brand.upsert({
    where: { tenant_id_name: { tenant_id: tenant.id, name: "Generic" } },
    update: {},
    create: {
      tenant_id: tenant.id,
      name: "Generic",
      description: "Generic brand",
    },
  });

  // ── Product ──
  const product = await prisma.product.create({
    data: {
      tenant_id: tenant.id,
      category_id: category.id,
      brand_id: brand.id,
      name: "Sample Laptop",
      description: "A great laptop",
      price: 999.99,
      status: "ACTIVE",
    },
  });

  // ── Product Image ──
  await prisma.productImage.create({
    data: {
      product_id: product.id,
      image_url: "https://via.placeholder.com/600",
      is_primary: true,
      display_order: 0,
    },
  });

  // ── Inventory (no variant) ──
  await prisma.inventory.create({
    data: {
      product_id: product.id,
      stock_quantity: 50,
      reorder_level: 5,
    },
  });

  // ── Shipping Method ──
  await prisma.shippingMethod.create({
    data: {
      tenant_id: tenant.id,
      name: "Standard Shipping",
      description: "5-7 business days",
      price: 5.99,
      is_active: true,
    },
  });

  // ── Payment Method ──
  await prisma.paymentMethod.create({
    data: {
      tenant_id: tenant.id,
      name: "PayPal",
      is_active: true,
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