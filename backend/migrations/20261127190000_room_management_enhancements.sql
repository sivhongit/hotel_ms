-- Migration to enhance room management per requirements
-- 1. Add new room statuses (RESERVED, CLEANING)
-- 2. Add floor column to rooms table
-- 3. Add description and images to room_types table

-- Add new statuses to rooms check constraint (drop and recreate)
ALTER TABLE rooms DROP CONSTRAINT IF EXISTS rooms_status_check;
ALTER TABLE rooms ADD CONSTRAINT rooms_status_check CHECK (status = ANY (ARRAY['AVAILABLE'::text, 'OCCUPIED'::text, 'MAINTENANCE'::text, 'RESERVED'::text, 'CLEANING'::text]));

-- Add floor column to rooms
ALTER TABLE rooms ADD COLUMN IF NOT EXISTS floor INTEGER;

-- Add description and images to room_types
ALTER TABLE room_types ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE room_types ADD COLUMN IF NOT EXISTS images TEXT[];

-- Add bed_configuration enum type
CREATE TYPE bed_configuration AS ENUM ('SINGLE', 'DOUBLE', 'BUNK');

-- Add bed_configuration column to room_types
ALTER TABLE room_types ADD COLUMN IF NOT EXISTS bed_configuration bed_configuration;

-- Update room type names to match requirements if needed (Standard, Deluxe, Executive, Suite, Family)
-- This is optional - can be done via application