CREATE TYPE "public"."cosmetic_category" AS ENUM('head', 'face', 'back', 'accessory', 'weapon', 'pet', 'prop', 'rug');--> statement-breakpoint
CREATE TYPE "public"."decision" AS ENUM('accept', 'reject');--> statement-breakpoint
CREATE TYPE "public"."ending_result" AS ENUM('win', 'lose', 'special');--> statement-breakpoint
CREATE TYPE "public"."event_category" AS ENUM('message', 'call');--> statement-breakpoint
CREATE TYPE "public"."event_kind" AS ENUM('scam', 'good');--> statement-breakpoint
CREATE TYPE "public"."event_source" AS ENUM('vote', 'random');--> statement-breakpoint
CREATE TABLE "admins" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"password_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "admins_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "cosmetics" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"category" "cosmetic_category" NOT NULL,
	"image_url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "desire_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"image_url" text,
	"monster_id" uuid NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" text NOT NULL,
	"kind" "event_kind" NOT NULL,
	"category" "event_category" NOT NULL,
	"effect_money" integer DEFAULT 0 NOT NULL,
	"effect_need" integer,
	"drop_cosmetic_id" uuid,
	"caller_name" text,
	"caller_number" text,
	"audio_url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "game_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"game_id" uuid NOT NULL,
	"round" integer NOT NULL,
	"index" integer NOT NULL,
	"event_id" uuid NOT NULL,
	"source" "event_source" NOT NULL,
	"decision" "decision",
	"by_timeout" boolean DEFAULT false NOT NULL,
	"balance_after" integer,
	"need_after" integer,
	"decided_at" timestamp with time zone,
	CONSTRAINT "game_events_game_id_round_index_unique" UNIQUE("game_id","round","index")
);
--> statement-breakpoint
CREATE TABLE "games" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kiosk_id" uuid,
	"desire_item_id" uuid,
	"monster_id" uuid,
	"monster_name" text,
	"round_types" jsonb NOT NULL,
	"money" integer NOT NULL,
	"need" integer NOT NULL,
	"form" integer NOT NULL,
	"cosmetic_ids" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"result" "ending_result",
	"card_token" text,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ended_at" timestamp with time zone,
	"aborted" boolean DEFAULT false NOT NULL,
	CONSTRAINT "games_card_token_unique" UNIQUE("card_token")
);
--> statement-breakpoint
CREATE TABLE "kiosks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"token_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"revoked_at" timestamp with time zone,
	CONSTRAINT "kiosks_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
CREATE TABLE "monsters" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"species" text NOT NULL,
	"origin_info" text DEFAULT '' NOT NULL,
	"history" text DEFAULT '' NOT NULL,
	"base_need" integer DEFAULT 50 NOT NULL,
	"form1_url" text,
	"form2_url" text,
	"form3_url" text,
	"form4_url" text,
	"egg_url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "reward_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"image_url" text,
	"weight" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "settings" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"start_money" integer DEFAULT 8000 NOT NULL,
	"decision_seconds" integer DEFAULT 20 NOT NULL,
	"call_seconds" integer DEFAULT 30 NOT NULL,
	"vote_limit" integer DEFAULT 30 NOT NULL,
	"default_need_step" integer DEFAULT 10 NOT NULL,
	"bgm_volume" real DEFAULT 0.6 NOT NULL,
	"sfx_volume" real DEFAULT 0.8 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "voter_rewards" (
	"voter_id" uuid NOT NULL,
	"game_id" uuid NOT NULL,
	"reward_item_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "voter_rewards_voter_id_game_id_pk" PRIMARY KEY("voter_id","game_id")
);
--> statement-breakpoint
CREATE TABLE "voters" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"game_id" uuid,
	"name" text NOT NULL,
	"joined_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "votes" (
	"voter_id" uuid NOT NULL,
	"game_id" uuid NOT NULL,
	"round" integer NOT NULL,
	"event_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "votes_voter_id_game_id_round_event_id_pk" PRIMARY KEY("voter_id","game_id","round","event_id")
);
--> statement-breakpoint
ALTER TABLE "desire_items" ADD CONSTRAINT "desire_items_monster_id_monsters_id_fk" FOREIGN KEY ("monster_id") REFERENCES "public"."monsters"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_drop_cosmetic_id_cosmetics_id_fk" FOREIGN KEY ("drop_cosmetic_id") REFERENCES "public"."cosmetics"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "game_events" ADD CONSTRAINT "game_events_game_id_games_id_fk" FOREIGN KEY ("game_id") REFERENCES "public"."games"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "game_events" ADD CONSTRAINT "game_events_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "games" ADD CONSTRAINT "games_kiosk_id_kiosks_id_fk" FOREIGN KEY ("kiosk_id") REFERENCES "public"."kiosks"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "games" ADD CONSTRAINT "games_desire_item_id_desire_items_id_fk" FOREIGN KEY ("desire_item_id") REFERENCES "public"."desire_items"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "games" ADD CONSTRAINT "games_monster_id_monsters_id_fk" FOREIGN KEY ("monster_id") REFERENCES "public"."monsters"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "voter_rewards" ADD CONSTRAINT "voter_rewards_voter_id_voters_id_fk" FOREIGN KEY ("voter_id") REFERENCES "public"."voters"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "voter_rewards" ADD CONSTRAINT "voter_rewards_game_id_games_id_fk" FOREIGN KEY ("game_id") REFERENCES "public"."games"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "voter_rewards" ADD CONSTRAINT "voter_rewards_reward_item_id_reward_items_id_fk" FOREIGN KEY ("reward_item_id") REFERENCES "public"."reward_items"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "voters" ADD CONSTRAINT "voters_game_id_games_id_fk" FOREIGN KEY ("game_id") REFERENCES "public"."games"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "votes" ADD CONSTRAINT "votes_voter_id_voters_id_fk" FOREIGN KEY ("voter_id") REFERENCES "public"."voters"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "votes" ADD CONSTRAINT "votes_game_id_games_id_fk" FOREIGN KEY ("game_id") REFERENCES "public"."games"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "votes" ADD CONSTRAINT "votes_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE no action ON UPDATE no action;