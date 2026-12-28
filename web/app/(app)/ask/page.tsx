"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Chat } from "@/components/Chat";
import { PageTitle } from "@/components/ui";

export default function AskPage() {
  const router = useRouter();
  const fromUrl = useSearchParams().get("q") ?? "";
  const [question, setQuestion] = useState(fromUrl);
  if (fromUrl && fromUrl !== question) setQuestion(fromUrl);

  // Se quita de la URL para no volver a preguntar (y gastar IA) al recargar.
  useEffect(() => {
    if (fromUrl) router.replace("/ask");
  }, [fromUrl, router]);
  return (
    <>
      <PageTitle
        title="Pregúntale al equipo"
        hint="Busca en las tareas, el historial, las decisiones y las notas de todos los proyectos. Si no hay información, lo dice en vez de inventar."
      />
      <Chat
        initial={question}
        examples={[
          "¿En qué está trabajando cada persona?",
          "¿Qué decisiones tomamos y por qué?",
          "¿Qué problemas siguen abiertos?",
          "¿Qué se avanzó esta semana?",
        ]}
      />
    </>
  );
}
