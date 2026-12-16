import { useState, type FormEvent } from "react";
import { Button, Input } from "@chakra-ui/react";
import { FechaInput } from "@/components/FechaInput";
import { normalizarCaravana } from "@/features/animales/utils/caravana";
import { normalizeBackendDetail } from "@/features/auth";
import { ApiError } from "@/services/httpClient";
import { localNaiveNow } from "@/utils/localDateTime";
import type { PartoDatos, ResultadoParto } from "../types";
import "@/features/servicios/components/servicios.css";
import "../reproduccion.css";

// Cortas para que entren en el celular; la leyenda aclara que es el ternero.
const RESULTADOS: { value: ResultadoParto; label: string }[] = [
  { value: "VIVO", label: "Vivo" },
  { value: "MUERTO", label: "Muerto" },
  { value: "ABORTO", label: "Aborto" },
];
const SEXOS = [
  { value: "", label: "Sin dato" },
  { value: "HEMBRA", label: "Hembra" },
  { value: "MACHO", label: "Macho" },
] as const;

type Props = {
  titulo: string;
  /** Se pide la caravana de la madre (carga en la recorrida). Si viene, se precarga. */
  conCaravana?: boolean;
  caravanaInicial?: string;
  inicial?: PartoDatos;
  textoGuardar?: string;
  onGuardar: (datos: PartoDatos & { caravana: string }) => Promise<void>;
  onCancelar?: () => void;
  onBorrar?: () => Promise<void>;
};

/** Carga rápida de un parto: madre, fecha y resultado; el sexo es opcional.
 * Pensado para el celular durante la recorrida. */
export function PartoForm({
  titulo,
  conCaravana = false,
  caravanaInicial = "",
  inicial,
  textoGuardar = "Guardar parto",
  onGuardar,
  onCancelar,
  onBorrar,
}: Props) {
  const hoy = localNaiveNow().slice(0, 10);
  const [caravana, setCaravana] = useState(caravanaInicial);
  const [fecha, setFecha] = useState(inicial?.fecha ?? hoy);
  const [resultado, setResultado] = useState<ResultadoParto | "">(inicial?.resultado ?? "");
  const [sexo, setSexo] = useState<"" | "MACHO" | "HEMBRA">(inicial?.sexo_cria ?? "");
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);

  const ejecutar = async (accion: () => Promise<void>) => {
    setOcupado(true);
    setError("");
    try {
      await accion();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? (normalizeBackendDetail(err.detail) ?? "No se pudo guardar el parto.")
          : "No se pudo guardar el parto. Probá nuevamente.",
      );
    } finally {
      setOcupado(false);
    }
  };

  const enviar = (event: FormEvent) => {
    event.preventDefault();
    if (ocupado) return;
    if (conCaravana && !caravana) return setError("Escribí la caravana de la madre.");
    if (!fecha) return setError("Elegí la fecha del parto.");
    if (!resultado) return setError("Elegí si el ternero nació vivo, muerto o fue un aborto.");
    void ejecutar(() =>
      onGuardar({ caravana, fecha, resultado, sexo_cria: resultado === "ABORTO" ? null : sexo || null }),
    );
  };

  return (
    <form className="parto-form" onSubmit={enviar} aria-label={titulo}>
      <h3>{titulo}</h3>
      {conCaravana && (
        <label className="parto-form__campo">
          Caravana de la madre
          <Input
            bg="var(--panel)"
            autoComplete="off"
            autoCapitalize="characters"
            value={caravana}
            onChange={(e) => setCaravana(normalizarCaravana(e.target.value))}
          />
        </label>
      )}
      <label className="parto-form__campo">
        Fecha del parto
        <FechaInput value={fecha} max={hoy} aria-label="Fecha del parto" onChange={setFecha} />
      </label>
      <fieldset className="parto-form__campo">
        <legend>Ternero</legend>
        <div className="diagnostico__opciones parto-form__opciones" role="radiogroup" aria-label="Resultado del parto">
          {RESULTADOS.map(({ value, label }) => (
            <label
              key={value}
              className={`diagnostico__opcion${resultado === value ? " diagnostico__opcion--activa" : ""}`}>
              <input
                type="radio"
                name="resultado-parto"
                value={value}
                checked={resultado === value}
                onChange={() => setResultado(value)}
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      {resultado !== "ABORTO" && (
        <fieldset className="parto-form__campo">
          <legend>Sexo del ternero (opcional)</legend>
          <div className="diagnostico__opciones parto-form__opciones" role="radiogroup" aria-label="Sexo del ternero">
            {SEXOS.map(({ value, label }) => (
              <label
                key={value}
                className={`diagnostico__opcion${sexo === value ? " diagnostico__opcion--activa" : ""}`}>
                <input
                  type="radio"
                  name="sexo-cria"
                  value={value}
                  checked={sexo === value}
                  onChange={() => setSexo(value)}
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {error && (
        <p className="parto-form__error" role="alert">
          {error}
        </p>
      )}
      <div className="parto-form__acciones">
        {onBorrar && (
          <Button variant="ghost" colorPalette="red" disabled={ocupado} onClick={() => void ejecutar(onBorrar)}>
            Borrar parto
          </Button>
        )}
        {onCancelar && (
          <Button variant="outline" bg="var(--panel)" disabled={ocupado} onClick={onCancelar}>
            Cancelar
          </Button>
        )}
        <Button type="submit" colorPalette="brand" loading={ocupado}>
          {textoGuardar}
        </Button>
      </div>
    </form>
  );
}
