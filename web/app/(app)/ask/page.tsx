"use client";

import { Chat } from "@/components/Chat";
import { PageTitle } from "@/components/ui";

export default function AskPage() {
  return (
    <>
      <PageTitle
        title="Pregúntale al equipo"
        hint="Busca en las tareas, el historial, las decisiones y las notas de todos los proyectos. Si no hay información, lo dice en vez de inventar."
      />
      <Chat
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
