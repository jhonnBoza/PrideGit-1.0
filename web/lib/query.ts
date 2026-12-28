import { useCallback, useEffect, useState } from "react";

// Desempaqueta una consulta de Supabase: devuelve los datos o lanza un error legible.
export async function must<T>(
  query: PromiseLike<{ data: T; error: { message: string } | null }>,
): Promise<NonNullable<T>> {
  const { data, error } = await query;
  if (error) {
    console.error(error);
    throw new Error("No se pudo completar. Intenta de nuevo.");
  }
  return data as NonNullable<T>;
}

// Carga datos al montar y permite recargarlos. "load" debe venir de useCallback.
export function useQuery<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    try {
      setData(await load());
      setError("");
    } catch (cause) {
      setError((cause as Error).message);
    }
  }, [load]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- setState ocurre tras await
    void reload();
  }, [reload]);

  return { data, error, reload };
}
