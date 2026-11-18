-- CustomCakeAI PostgreSQL Schema Export
-- Generated at: 2026-11-18T10:09:39.521325+00:00
-- Source: PostgreSQL 16.12 on x86_64-windows, compiled by msvc-19.51.36260, 64-bit

CREATE EXTENSION IF NOT EXISTS "vector";

CREATE SEQUENCE IF NOT EXISTS "password_reset_codes_id_seq" AS integer INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 NO CYCLE;

CREATE TABLE IF NOT EXISTS "accessories" (
    "accessory_id" uuid DEFAULT gen_random_uuid() NOT NULL,
    "name" character varying(150) NOT NULL,
    "image_url" character varying(500),
    "price" numeric(10,2) NOT NULL,
    "stock_qty" integer DEFAULT 0 NOT NULL,
    "created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "category" character varying(80) DEFAULT 'Toppers'::character varying,
    "is_active" boolean DEFAULT true,
    CONSTRAINT "accessories_pkey" PRIMARY KEY (accessory_id),
    CONSTRAINT "accessories_price_check" CHECK (price >= 0::numeric),
    CONSTRAINT "accessories_stock_qty_check" CHECK (stock_qty >= 0)
);

CREATE TABLE IF NOT EXISTS "audit_logs" (
    "log_id" uuid DEFAULT gen_random_uuid() NOT NULL,
    "actor_name" character varying(150) NOT NULL,
    "actor_role" character varying(50) NOT NULL,
    "action_category" character varying(50) NOT NULL,
    "action_title" character varying(255) NOT NULL,
    "target_ref" character varying(150) NOT NULL,
    "details" text NOT NULL,
    "severity" character varying(20) DEFAULT 'INFO'::character varying NOT NULL,
    "ip_address" character varying(64) DEFAULT '127.0.0.1'::character varying,
    "created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "audit_logs_pkey" PRIMARY KEY (log_id)
);

CREATE TABLE IF NOT EXISTS "cake_categories" (
    "category_id" uuid DEFAULT gen_random_uuid() NOT NULL,
    "category_name" character varying(100) NOT NULL,
    "icon" character varying(100),
    "created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT "cake_categories_pkey" PRIMARY KEY (category_id),
    CONSTRAINT "cake_categories_category_name_key" UNIQUE (category_name)
);

CREATE TABLE IF NOT EXISTS "password_reset_codes" (
    "id" integer DEFAULT nextval('password_reset_codes_id_seq'::regclass) NOT NULL,
    "email" character varying(255) NOT NULL,
    "code" character varying(10) NOT NULL,
    "expires_at" timestamp with time zone NOT NULL,
    "is_used" boolean DEFAULT false NOT NULL,
    "attempts" integer DEFAULT 0 NOT NULL,
    "created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT "password_reset_codes_pkey" PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS "system_settings" (
    "setting_key" character varying(100) NOT NULL,
    "setting_value" jsonb NOT NULL,
    "updated_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "system_settings_pkey" PRIMARY KEY (setting_key)
);

CREATE TABLE IF NOT EXISTS "users" (
    "user_id" uuid DEFAULT gen_random_uuid() NOT NULL,
    "full_name" character varying(150) NOT NULL,
    "email" character varying(255) NOT NULL,
    "password_hash" character varying(255),
    "phone" character varying(20),
    "role" character varying(30) DEFAULT 'CUSTOMER'::character varying NOT NULL,
    "auth_provider" character varying(30) DEFAULT 'LOCAL'::character varying NOT NULL,
    "is_active" boolean DEFAULT true NOT NULL,
    "created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updated_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "staff_code" character varying(50),
    "workstation" character varying(120),
    "specialty" character varying(150),
    CONSTRAINT "users_pkey" PRIMARY KEY (user_id),
    CONSTRAINT "users_email_key" UNIQUE (email),
    CONSTRAINT "users_auth_provider_check" CHECK (auth_provider::text = ANY (ARRAY['LOCAL'::character varying, 'GOOGLE'::character varying]::text[])),
    CONSTRAINT "users_role_check" CHECK (role::text = ANY (ARRAY['CUSTOMER'::character varying, 'SALES'::character varying, 'KITCHEN'::character varying, 'DECORATOR'::character varying, 'ADMIN'::character varying]::text[]))
);

CREATE TABLE IF NOT EXISTS "vouchers" (
    "voucher_id" uuid DEFAULT gen_random_uuid() NOT NULL,
    "code" character varying(50) NOT NULL,
    "discount_pct" numeric(5,2) NOT NULL,
    "valid_until" timestamp with time zone NOT NULL,
    "is_active" boolean DEFAULT true NOT NULL,
    "created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "description" text DEFAULT ''::text,
    "discount_type" character varying(20) DEFAULT 'PERCENT'::character varying,
    "discount_value" numeric(12,2) DEFAULT 10.00,
    "min_order_value" numeric(12,2) DEFAULT 0.00,
    "max_discount_amount" numeric(12,2) DEFAULT 0.00,
    "usage_limit" integer DEFAULT 100,
    "used_count" integer DEFAULT 0,
    "valid_from" timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "vouchers_pkey" PRIMARY KEY (voucher_id),
    CONSTRAINT "vouchers_code_key" UNIQUE (code),
    CONSTRAINT "vouchers_discount_pct_check" CHECK (discount_pct > 0::numeric AND discount_pct <= 100.0)
);

CREATE TABLE IF NOT EXISTS "ai_design_sessions" (
    "session_id" uuid DEFAULT gen_random_uuid() NOT NULL,
    "user_id" uuid,
    "prompt_text" text,
    "voice_stt" text,
    "concept_img_url" text,
    "created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT "ai_design_sessions_pkey" PRIMARY KEY (session_id)
);

CREATE TABLE IF NOT EXISTS "cakes" (
    "cake_id" uuid DEFAULT gen_random_uuid() NOT NULL,
    "category_id" uuid NOT NULL,
    "cake_name" character varying(200) NOT NULL,
    "image_url" character varying(500) NOT NULL,
    "base_price" numeric(12,2) NOT NULL,
    "clip_embedding" vector(512),
    "is_available" boolean DEFAULT true NOT NULL,
    "created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "daily_stock" integer DEFAULT 0 NOT NULL,
    "fulfillment_type" character varying(30) DEFAULT 'PRE_ORDER'::character varying NOT NULL,
    "prep_time_minutes" integer DEFAULT 30 NOT NULL,
    "description" text DEFAULT 'Artisanal atelier recipe baked fresh daily with premium ingredients.'::text,
    "flavor" character varying(200) DEFAULT 'Artisanal Sponge & Chiffon'::character varying,
    CONSTRAINT "cakes_pkey" PRIMARY KEY (cake_id),
    CONSTRAINT "cakes_base_price_check" CHECK (base_price >= 0::numeric)
);

CREATE TABLE IF NOT EXISTS "customer_addresses" (
    "customer_address_id" uuid DEFAULT gen_random_uuid() NOT NULL,
    "user_id" uuid NOT NULL,
    "district" character varying(100) NOT NULL,
    "street_address" character varying(255) NOT NULL,
    "distance_km" numeric(5,2) NOT NULL,
    "is_default" boolean DEFAULT false NOT NULL,
    "created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT "customer_addresses_pkey" PRIMARY KEY (customer_address_id),
    CONSTRAINT "customer_addresses_distance_km_check" CHECK (distance_km >= 0::numeric AND distance_km <= 15.0)
);

CREATE TABLE IF NOT EXISTS "notifications" (
    "notification_id" uuid DEFAULT gen_random_uuid() NOT NULL,
    "user_id" uuid,
    "title" character varying(200) NOT NULL,
    "message" text NOT NULL,
    "type" character varying(50) DEFAULT 'ORDER_STATUS'::character varying NOT NULL,
    "link_url" character varying(500),
    "created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT "notifications_pkey" PRIMARY KEY (notification_id)
);

CREATE TABLE IF NOT EXISTS "cake_accessories" (
    "cake_id" uuid NOT NULL,
    "accessory_id" uuid NOT NULL,
    CONSTRAINT "cake_accessories_pkey" PRIMARY KEY (cake_id, accessory_id)
);

CREATE TABLE IF NOT EXISTS "cake_embeddings" (
    "embedding_id" uuid DEFAULT gen_random_uuid() NOT NULL,
    "cake_id" uuid NOT NULL,
    "provider" text NOT NULL,
    "model_id" text NOT NULL,
    "model_version" text NOT NULL,
    "dim" integer NOT NULL,
    "normalized" boolean DEFAULT true NOT NULL,
    "embedding" vector(512) NOT NULL,
    "image_source" text DEFAULT 'catalog'::text NOT NULL,
    "image_license" text DEFAULT 'unspecified'::text NOT NULL,
    "approval_status" text DEFAULT 'APPROVED'::text NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT "cake_embeddings_pkey" PRIMARY KEY (embedding_id),
    CONSTRAINT "uq_cake_embeddings_cake_model" UNIQUE (cake_id, model_id),
    CONSTRAINT "cake_embeddings_approval_status_check" CHECK (approval_status = ANY (ARRAY['PENDING'::text, 'APPROVED'::text, 'REJECTED'::text])),
    CONSTRAINT "cake_embeddings_dim_check" CHECK (dim > 0)
);

CREATE TABLE IF NOT EXISTS "design_blueprints" (
    "blueprint_id" uuid DEFAULT gen_random_uuid() NOT NULL,
    "session_id" uuid NOT NULL,
    "diameter_cm" numeric(4,1) NOT NULL,
    "tiers" integer DEFAULT 1 NOT NULL,
    "sponge_flavor" character varying(100) NOT NULL,
    "frosting_color" character varying(50) NOT NULL,
    "canvas_data" jsonb,
    "created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT "design_blueprints_pkey" PRIMARY KEY (blueprint_id),
    CONSTRAINT "design_blueprints_session_id_key" UNIQUE (session_id),
    CONSTRAINT "design_blueprints_diameter_cm_check" CHECK (diameter_cm >= 12.0 AND diameter_cm <= 45.0),
    CONSTRAINT "design_blueprints_tiers_check" CHECK (tiers >= 1 AND tiers <= 4)
);

CREATE TABLE IF NOT EXISTS "orders" (
    "order_id" uuid DEFAULT gen_random_uuid() NOT NULL,
    "user_id" uuid NOT NULL,
    "approved_by_id" uuid,
    "voucher_id" uuid,
    "blueprint_id" uuid,
    "order_code" character varying(32) NOT NULL,
    "fulfillment_type" character varying(30) DEFAULT 'DELIVERY'::character varying NOT NULL,
    "delivery_address_snapshot" text NOT NULL,
    "cake_revenue" numeric(12,2) DEFAULT 0 NOT NULL,
    "shipping_fee" numeric(10,2) DEFAULT 0 NOT NULL,
    "discount_amount" numeric(10,2) DEFAULT 0 NOT NULL,
    "grand_total" numeric(12,2) NOT NULL,
    "due_time" timestamp with time zone NOT NULL,
    "order_status" character varying(40) DEFAULT 'SUBMITTED'::character varying NOT NULL,
    "created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updated_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "order_flow_type" character varying(30) DEFAULT 'BESPOKE_PREORDER'::character varying NOT NULL,
    "notification_email" character varying(255),
    "send_email_updates" boolean DEFAULT true NOT NULL,
    CONSTRAINT "orders_pkey" PRIMARY KEY (order_id),
    CONSTRAINT "orders_blueprint_id_key" UNIQUE (blueprint_id),
    CONSTRAINT "orders_order_code_key" UNIQUE (order_code),
    CONSTRAINT "check_order_flow_type" CHECK (order_flow_type::text = ANY (ARRAY['READY_TO_EAT_ONLY'::character varying, 'BESPOKE_PREORDER'::character varying, 'MIXED_CONSOLIDATED'::character varying]::text[])),
    CONSTRAINT "orders_cake_revenue_check" CHECK (cake_revenue >= 0::numeric),
    CONSTRAINT "orders_discount_amount_check" CHECK (discount_amount >= 0::numeric),
    CONSTRAINT "orders_fulfillment_type_check" CHECK (fulfillment_type::text = ANY (ARRAY['DELIVERY'::character varying, 'PICKUP'::character varying]::text[])),
    CONSTRAINT "orders_grand_total_check" CHECK (grand_total >= 0::numeric),
    CONSTRAINT "orders_order_status_check" CHECK (order_status::text = ANY (ARRAY['SUBMITTED'::character varying, 'PENDING_PAYMENT'::character varying, 'PAID_PENDING_APPROVAL'::character varying, 'APPROVED_FOR_PRODUCTION'::character varying, 'BAKING'::character varying, 'DECORATING'::character varying, 'COMPLETED_QA'::character varying, 'READY_FOR_HANDOFF'::character varying, 'READY_FOR_PICKUP'::character varying, 'OUT_FOR_DELIVERY'::character varying, 'DELIVERED'::character varying, 'COMPLETED'::character varying, 'CANCELLED'::character varying]::text[])),
    CONSTRAINT "orders_shipping_fee_check" CHECK (shipping_fee >= 0::numeric)
);

CREATE TABLE IF NOT EXISTS "order_items" (
    "order_item_id" uuid DEFAULT gen_random_uuid() NOT NULL,
    "order_id" uuid NOT NULL,
    "cake_id" uuid NOT NULL,
    "quantity" integer DEFAULT 1 NOT NULL,
    "price_at_purchase" numeric(12,2) NOT NULL,
    "selected_size_cm" numeric(4,1) NOT NULL,
    "frosting_color" character varying(50),
    "lettering_text" character varying(100),
    "created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "item_fulfillment_type" character varying(30) DEFAULT 'PRE_ORDER'::character varying NOT NULL,
    CONSTRAINT "order_items_pkey" PRIMARY KEY (order_item_id),
    CONSTRAINT "order_items_price_at_purchase_check" CHECK (price_at_purchase >= 0::numeric),
    CONSTRAINT "order_items_quantity_check" CHECK (quantity > 0)
);

CREATE TABLE IF NOT EXISTS "payments" (
    "payment_id" uuid DEFAULT gen_random_uuid() NOT NULL,
    "order_id" uuid NOT NULL,
    "pay_method" character varying(30) DEFAULT 'VIETQR_SEPAY'::character varying NOT NULL,
    "amount" numeric(12,2) NOT NULL,
    "pay_status" character varying(30) DEFAULT 'PENDING'::character varying NOT NULL,
    "sepay_tx_id" character varying(100),
    "created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT "payments_pkey" PRIMARY KEY (payment_id),
    CONSTRAINT "payments_sepay_tx_id_key" UNIQUE (sepay_tx_id),
    CONSTRAINT "payments_amount_check" CHECK (amount > 0::numeric),
    CONSTRAINT "payments_pay_method_check" CHECK (pay_method::text = ANY (ARRAY['VIETQR_SEPAY'::character varying, 'COD_SALES_CHECKOUT'::character varying, 'CASH'::character varying, 'COD'::character varying, 'VIETQR'::character varying]::text[])),
    CONSTRAINT "payments_pay_status_check" CHECK (pay_status::text = ANY (ARRAY['PENDING'::character varying, 'UNPAID'::character varying, 'SUCCESS'::character varying, 'PAID'::character varying, 'FAILED'::character varying]::text[]))
);

CREATE TABLE IF NOT EXISTS "production_tasks" (
    "production_task_id" uuid DEFAULT gen_random_uuid() NOT NULL,
    "order_id" uuid NOT NULL,
    "assigned_staff_id" uuid,
    "station_type" character varying(30) DEFAULT 'KITCHEN'::character varying NOT NULL,
    "task_status" character varying(30) DEFAULT 'PENDING'::character varying NOT NULL,
    "created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "completed_at" timestamp with time zone,
    CONSTRAINT "production_tasks_pkey" PRIMARY KEY (production_task_id),
    CONSTRAINT "production_tasks_order_id_key" UNIQUE (order_id),
    CONSTRAINT "production_tasks_station_type_check" CHECK (station_type::text = ANY (ARRAY['KITCHEN'::character varying, 'DECOR'::character varying]::text[])),
    CONSTRAINT "production_tasks_task_status_check" CHECK (task_status::text = ANY (ARRAY['PENDING'::character varying, 'IN_PROGRESS'::character varying, 'COMPLETED'::character varying]::text[]))
);

CREATE TABLE IF NOT EXISTS "qa_inspections" (
    "inspection_id" uuid DEFAULT gen_random_uuid() NOT NULL,
    "production_task_id" uuid NOT NULL,
    "inspected_by_id" uuid NOT NULL,
    "cake_pic" character varying(500) NOT NULL,
    "box_pic" character varying(500) NOT NULL,
    "inspected_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT "qa_inspections_pkey" PRIMARY KEY (inspection_id)
);

-- Foreign Keys
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ai_design_sessions_user_id_fkey') THEN
    ALTER TABLE "ai_design_sessions" ADD CONSTRAINT "ai_design_sessions_user_id_fkey" FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'cakes_category_id_fkey') THEN
    ALTER TABLE "cakes" ADD CONSTRAINT "cakes_category_id_fkey" FOREIGN KEY (category_id) REFERENCES cake_categories(category_id) ON DELETE RESTRICT;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'customer_addresses_user_id_fkey') THEN
    ALTER TABLE "customer_addresses" ADD CONSTRAINT "customer_addresses_user_id_fkey" FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'notifications_user_id_fkey') THEN
    ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_fkey" FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'cake_accessories_accessory_id_fkey') THEN
    ALTER TABLE "cake_accessories" ADD CONSTRAINT "cake_accessories_accessory_id_fkey" FOREIGN KEY (accessory_id) REFERENCES accessories(accessory_id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'cake_accessories_cake_id_fkey') THEN
    ALTER TABLE "cake_accessories" ADD CONSTRAINT "cake_accessories_cake_id_fkey" FOREIGN KEY (cake_id) REFERENCES cakes(cake_id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'cake_embeddings_cake_id_fkey') THEN
    ALTER TABLE "cake_embeddings" ADD CONSTRAINT "cake_embeddings_cake_id_fkey" FOREIGN KEY (cake_id) REFERENCES cakes(cake_id) ON DELETE RESTRICT;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'design_blueprints_session_id_fkey') THEN
    ALTER TABLE "design_blueprints" ADD CONSTRAINT "design_blueprints_session_id_fkey" FOREIGN KEY (session_id) REFERENCES ai_design_sessions(session_id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'orders_approved_by_id_fkey') THEN
    ALTER TABLE "orders" ADD CONSTRAINT "orders_approved_by_id_fkey" FOREIGN KEY (approved_by_id) REFERENCES users(user_id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'orders_blueprint_id_fkey') THEN
    ALTER TABLE "orders" ADD CONSTRAINT "orders_blueprint_id_fkey" FOREIGN KEY (blueprint_id) REFERENCES design_blueprints(blueprint_id) ON DELETE RESTRICT;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'orders_user_id_fkey') THEN
    ALTER TABLE "orders" ADD CONSTRAINT "orders_user_id_fkey" FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE RESTRICT;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'orders_voucher_id_fkey') THEN
    ALTER TABLE "orders" ADD CONSTRAINT "orders_voucher_id_fkey" FOREIGN KEY (voucher_id) REFERENCES vouchers(voucher_id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'order_items_cake_id_fkey') THEN
    ALTER TABLE "order_items" ADD CONSTRAINT "order_items_cake_id_fkey" FOREIGN KEY (cake_id) REFERENCES cakes(cake_id) ON DELETE RESTRICT;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'order_items_order_id_fkey') THEN
    ALTER TABLE "order_items" ADD CONSTRAINT "order_items_order_id_fkey" FOREIGN KEY (order_id) REFERENCES orders(order_id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'payments_order_id_fkey') THEN
    ALTER TABLE "payments" ADD CONSTRAINT "payments_order_id_fkey" FOREIGN KEY (order_id) REFERENCES orders(order_id) ON DELETE RESTRICT;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'production_tasks_assigned_staff_id_fkey') THEN
    ALTER TABLE "production_tasks" ADD CONSTRAINT "production_tasks_assigned_staff_id_fkey" FOREIGN KEY (assigned_staff_id) REFERENCES users(user_id) ON DELETE SET NULL;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'production_tasks_order_id_fkey') THEN
    ALTER TABLE "production_tasks" ADD CONSTRAINT "production_tasks_order_id_fkey" FOREIGN KEY (order_id) REFERENCES orders(order_id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'qa_inspections_inspected_by_id_fkey') THEN
    ALTER TABLE "qa_inspections" ADD CONSTRAINT "qa_inspections_inspected_by_id_fkey" FOREIGN KEY (inspected_by_id) REFERENCES users(user_id) ON DELETE RESTRICT;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'qa_inspections_production_task_id_fkey') THEN
    ALTER TABLE "qa_inspections" ADD CONSTRAINT "qa_inspections_production_task_id_fkey" FOREIGN KEY (production_task_id) REFERENCES production_tasks(production_task_id) ON DELETE CASCADE;
  END IF;
END $$;

-- Indexes (including pgvector / GIN / btree)
CREATE INDEX IF NOT EXISTS idx_password_reset_email ON public.password_reset_codes USING btree (lower((email)::text), is_used);
CREATE INDEX IF NOT EXISTS idx_users_email ON public.users USING btree (email);
CREATE INDEX IF NOT EXISTS idx_users_role ON public.users USING btree (role);
CREATE INDEX IF NOT EXISTS idx_vouchers_code ON public.vouchers USING btree (code);
CREATE INDEX IF NOT EXISTS idx_ai_sessions_user ON public.ai_design_sessions USING btree (user_id);
CREATE INDEX IF NOT EXISTS idx_cakes_category ON public.cakes USING btree (category_id);
CREATE INDEX IF NOT EXISTS idx_cakes_clip_hnsw ON public.cakes USING hnsw (clip_embedding vector_cosine_ops);
CREATE INDEX IF NOT EXISTS idx_addresses_user ON public.customer_addresses USING btree (user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_type ON public.notifications USING btree (type);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications USING btree (user_id);
CREATE INDEX IF NOT EXISTS ix_cake_embeddings_cake ON public.cake_embeddings USING btree (cake_id);
CREATE INDEX IF NOT EXISTS idx_blueprints_session ON public.design_blueprints USING btree (session_id);
CREATE INDEX IF NOT EXISTS idx_orders_code ON public.orders USING btree (order_code);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders USING btree (order_status);
CREATE INDEX IF NOT EXISTS idx_orders_user ON public.orders USING btree (user_id);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON public.order_items USING btree (order_id);
CREATE INDEX IF NOT EXISTS idx_payments_order ON public.payments USING btree (order_id);
CREATE INDEX IF NOT EXISTS idx_payments_sepay ON public.payments USING btree (sepay_tx_id);
CREATE INDEX IF NOT EXISTS idx_production_tasks_order ON public.production_tasks USING btree (order_id);
CREATE INDEX IF NOT EXISTS idx_production_tasks_staff ON public.production_tasks USING btree (assigned_staff_id);
CREATE INDEX IF NOT EXISTS idx_qa_task ON public.qa_inspections USING btree (production_task_id);

-- Views
CREATE OR REPLACE VIEW "cake_designs" AS
 SELECT b.blueprint_id AS cake_design_id,
    b.blueprint_id,
    b.session_id,
    COALESCE(b.canvas_data ->> 'occasion'::text, s.prompt_text, 'Celebration & Party'::text) AS occasion,
    b.sponge_flavor,
    b.frosting_color AS frosting_type,
    b.frosting_color,
    COALESCE(b.canvas_data ->> 'lettering_text'::text, b.canvas_data ->> 'inscription_text'::text, ''::text) AS inscription_text,
    COALESCE(b.canvas_data ->> 'lettering_text'::text, b.canvas_data ->> 'inscription_text'::text, ''::text) AS lettering_text,
    b.tiers,
    b.diameter_cm AS size_cm,
    b.diameter_cm,
    COALESCE(s.prompt_text, b.canvas_data ->> 'prompt_text'::text, ''::text) AS ai_prompt,
    COALESCE(s.concept_img_url, b.canvas_data ->> 'concept_img_url'::text, ''::text) AS concept_image_url,
    b.canvas_data,
    b.created_at
   FROM design_blueprints b
     LEFT JOIN ai_design_sessions s ON b.session_id = s.session_id;
