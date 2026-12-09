-- Conceito de Café — migração 0002_print_feed_token.
-- Token do feed de impressão (ponte do PC da loja), criado pelo dono
-- na própria área do dono. NULL = feed desativado (sem token no banco;
-- a variável PRINT_FEED_TOKEN continua valendo como fallback).
ALTER TABLE "settings" ADD COLUMN "printFeedToken" TEXT;
