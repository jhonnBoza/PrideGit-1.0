import { expect, test } from "vitest";
import { textToEmbed } from "../lib/ai/gemini";

test("el punto final no cambia lo que se compara", () => {
  expect(textToEmbed("Preparar las diapositivas. ")).toBe("Preparar las diapositivas");
  expect(textToEmbed("Preparar las diapositivas")).toBe("Preparar las diapositivas");
});

test("los puntos de adentro y las preguntas se respetan", () => {
  expect(textToEmbed("Usar v1.2. Luego migrar...")).toBe("Usar v1.2. Luego migrar");
  expect(textToEmbed("¿Por qué Redis?")).toBe("¿Por qué Redis?");
});