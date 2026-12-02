-- CreateEnum
CREATE TYPE "Role" AS ENUM ('ADMIN', 'USER');

-- CreateEnum
CREATE TYPE "MaterialType" AS ENUM ('CONCRETO', 'FIBRA');

-- CreateEnum
CREATE TYPE "MaterialCategory" AS ENUM ('POSTE', 'CRUZETA');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "email" VARCHAR(180) NOT NULL,
    "password_hash" VARCHAR(255) NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'USER',
    "active" BOOLEAN NOT NULL DEFAULT true,
    "can_view_reports" BOOLEAN NOT NULL DEFAULT true,
    "can_export_reports" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "regions" (
    "id" UUID NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "regions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "logistic_centers" (
    "id" UUID NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "region_id" UUID NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "logistic_centers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cities" (
    "id" UUID NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "logistic_center_id" UUID NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "materials" (
    "id" UUID NOT NULL,
    "code" VARCHAR(30) NOT NULL,
    "description" VARCHAR(160) NOT NULL,
    "type" "MaterialType" NOT NULL,
    "category" "MaterialCategory" NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "materials_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "counts" (
    "id" UUID NOT NULL,
    "client_request_id" UUID NOT NULL,
    "count_date" DATE NOT NULL,
    "responsible" VARCHAR(160) NOT NULL,
    "region_id" UUID NOT NULL,
    "logistic_center_id" UUID NOT NULL,
    "city_id" UUID NOT NULL,
    "created_by_id" UUID NOT NULL,
    "region_name_snapshot" VARCHAR(120) NOT NULL,
    "logistic_center_name_snapshot" VARCHAR(120) NOT NULL,
    "city_name_snapshot" VARCHAR(120) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "counts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "count_items" (
    "id" UUID NOT NULL,
    "count_id" UUID NOT NULL,
    "material_id" UUID NOT NULL,
    "material_code_snapshot" VARCHAR(30) NOT NULL,
    "material_description_snapshot" VARCHAR(160) NOT NULL,
    "material_type_snapshot" "MaterialType" NOT NULL,
    "material_category_snapshot" "MaterialCategory" NOT NULL,
    "quantity" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "count_items_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "count_items_quantity_nonnegative" CHECK ("quantity" >= 0)
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");
CREATE INDEX "users_active_idx" ON "users"("active");

CREATE UNIQUE INDEX "regions_name_key" ON "regions"("name");
CREATE INDEX "regions_active_idx" ON "regions"("active");

CREATE UNIQUE INDEX "logistic_centers_region_id_name_key" ON "logistic_centers"("region_id", "name");
CREATE INDEX "logistic_centers_region_id_active_idx" ON "logistic_centers"("region_id", "active");

CREATE UNIQUE INDEX "cities_logistic_center_id_name_key" ON "cities"("logistic_center_id", "name");
CREATE INDEX "cities_logistic_center_id_active_idx" ON "cities"("logistic_center_id", "active");

CREATE UNIQUE INDEX "materials_code_key" ON "materials"("code");
CREATE INDEX "materials_type_category_active_idx" ON "materials"("type", "category", "active");
CREATE INDEX "materials_active_idx" ON "materials"("active");

CREATE UNIQUE INDEX "counts_client_request_id_key" ON "counts"("client_request_id");
CREATE INDEX "counts_count_date_idx" ON "counts"("count_date");
CREATE INDEX "counts_region_id_idx" ON "counts"("region_id");
CREATE INDEX "counts_logistic_center_id_idx" ON "counts"("logistic_center_id");
CREATE INDEX "counts_city_id_idx" ON "counts"("city_id");
CREATE INDEX "counts_responsible_idx" ON "counts"("responsible");
CREATE INDEX "counts_created_at_idx" ON "counts"("created_at");
CREATE INDEX "counts_logistic_center_id_city_id_count_date_idx" ON "counts"("logistic_center_id", "city_id", "count_date");

CREATE UNIQUE INDEX "count_items_count_id_material_id_key" ON "count_items"("count_id", "material_id");
CREATE INDEX "count_items_count_id_idx" ON "count_items"("count_id");
CREATE INDEX "count_items_material_id_idx" ON "count_items"("material_id");

-- AddForeignKey
ALTER TABLE "logistic_centers" ADD CONSTRAINT "logistic_centers_region_id_fkey" FOREIGN KEY ("region_id") REFERENCES "regions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cities" ADD CONSTRAINT "cities_logistic_center_id_fkey" FOREIGN KEY ("logistic_center_id") REFERENCES "logistic_centers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "counts" ADD CONSTRAINT "counts_region_id_fkey" FOREIGN KEY ("region_id") REFERENCES "regions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "counts" ADD CONSTRAINT "counts_logistic_center_id_fkey" FOREIGN KEY ("logistic_center_id") REFERENCES "logistic_centers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "counts" ADD CONSTRAINT "counts_city_id_fkey" FOREIGN KEY ("city_id") REFERENCES "cities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "counts" ADD CONSTRAINT "counts_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "count_items" ADD CONSTRAINT "count_items_count_id_fkey" FOREIGN KEY ("count_id") REFERENCES "counts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "count_items" ADD CONSTRAINT "count_items_material_id_fkey" FOREIGN KEY ("material_id") REFERENCES "materials"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
