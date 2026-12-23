import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Button, Field, Input, Skeleton, Textarea } from "@chakra-ui/react";
import { toast } from "react-toastify";
import { FechaInput } from "@/components/FechaInput";
import { labelsDeCategorias, sexoDeCategoria } from "@/features/animales/constants";
import { getAnimales } from "@/features/animales/services/animalesService";
import { normalizeBackendDetail } from "@/features/auth";
import { diaDe, formatDiaMes } from "@/features/ciclo/fechas";
import { getLotes } from "@/features/lotes/services/lotesService";
import type { LoteOption } from "@/features/lotes/types";
import { ApiError } from "@/services/httpClient";
import { asociarLoteServicio, crearServicio } from "../../services/serviciosService";
import { validateServicioNuevoForm, type ServicioNuevoFieldErrors } from "../../utils/serviciosValidation";

type Props = {
  cicloId: number;
  /** "Servicio 2026-27": nombre si no se escribe otro. */
  nombrePorDefecto: string;
  inicio: string;
  fin: string;
  onCancelar: () => void;
  onDefinido: (servicioId: number) => void;
};

/** Alta del servicio dentro del ciclo: fechas sugeridas por el ciclo, lotes
 * de vientres y de toros por separado y un resumen de lo que va a pasar. */
export function DefinirServicio({ cicloId, nombrePorDefecto, inicio, fin, onCancelar, onDefinido }: Props) {
  const [valores, setValores] = useState({ nombre: "", fecha_inicio: inicio, fecha_fin: fin, observaciones: "" });
  const [errores, setErrores] = useState<ServicioNuevoFieldErrors>({});
  const [lotes, setLotes] = useState<LoteOption[] | null>(null);
  const [animalesPorLote, setAnimalesPorLote] = useState<Map<number, number>>(new Map());
  const [elegidos, setElegidos] = useState<Set<number>>(new Set());
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([getLotes(), getAnimales({ estado: "ACTIVO" })])
      .then(([todos, animales]) => {
        const conteo = new Map<number, number>();
        for (const animal of animales) {
          if (animal.lote_id != null) conteo.set(animal.lote_id, (conteo.get(animal.lote_id) ?? 0) + 1);
        }
        setAnimalesPorLote(conteo);
        setLotes(todos.filter((l) => l.activo));
      })
      .catch(() => setError("No se pudieron cargar los lotes."));
  }, []);

  const { vientres, toros } = useMemo(() => {
    const deSexo = (sexo: "HEMBRA" | "MACHO") =>
      (lotes ?? []).filter((l) => sexoDeCategoria(l.categorias[0]) === sexo);
    return { vientres: deSexo("HEMBRA"), toros: deSexo("MACHO") };
  }, [lotes]);

  const contar = (grupo: LoteOption[]) =>
    grupo.filter((l) => elegidos.has(l.id)).reduce((total, l) => total + (animalesPorLote.get(l.id) ?? 0), 0);
  const cantidadVientres = contar(vientres);
  const cantidadToros = contar(toros);
  const dias =
    valores.fecha_inicio && valores.fecha_fin ? diaDe(valores.fecha_fin) - diaDe(valores.fecha_inicio) : null;

  const alternar = (id: number) =>
    setElegidos((actual) => {
      const siguiente = new Set(actual);
      if (siguiente.has(id)) siguiente.delete(id);
      else siguiente.add(id);
      return siguiente;
    });

  const cambiar = (campo: keyof typeof valores, valor: string) => {
    setValores((actual) => ({ ...actual, [campo]: valor }));
    setErrores((actual) => ({ ...actual, [campo]: undefined }));
    setError("");
  };

  const definir = async (event: FormEvent) => {
    event.preventDefault();
    if (guardando) return;
    const nuevos = validateServicioNuevoForm(valores);
    setErrores(nuevos);
    if (Object.keys(nuevos).length > 0) return;
    setGuardando(true);
    try {
      const servicio = await crearServicio({
        nombre: valores.nombre.trim() || nombrePorDefecto,
        fecha_inicio: valores.fecha_inicio,
        fecha_fin: valores.fecha_fin,
        observaciones: valores.observaciones.trim(),
        ciclo_id: cicloId,
      });
      const resultados = await Promise.allSettled(
        [...elegidos].map((loteId) => asociarLoteServicio(servicio.id, loteId)),
      );
      const fallidos = resultados.filter((r) => r.status === "rejected").length;
      if (fallidos > 0) {
        toast.error(`Servicio definido, pero no se pudieron sumar ${fallidos} lote(s). Agregalos con "Editar lotes".`);
      } else {
        toast.success("Servicio definido.");
      }
      onDefinido(servicio.id);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? (normalizeBackendDetail(err.detail) ?? "No se pudo definir el servicio.")
          : "No se pudo definir el servicio. Probá nuevamente.",
      );
      setGuardando(false);
    }
  };

  const grupoLotes = (titulo: string, grupo: LoteOption[], vacio: string) => (
    <fieldset className="definir-servicio__grupo">
      <legend>{titulo}</legend>
      {lotes === null ? (
        <div role="status" aria-busy="true">
          <span className="sr-only">Cargando lotes…</span>
          <ul>
            {[0, 1, 2].map((i) => (
              <li key={i} className="definir-servicio__lote">
                <Skeleton height="16px" width="16px" />
                <Skeleton height="1rem" flex="1" />
              </li>
            ))}
          </ul>
        </div>
      ) : grupo.length === 0 ? (
        <p className="ciclo-etapa__vacio">{vacio}</p>
      ) : (
        <ul>
          {grupo.map((lote) => (
            <li key={lote.id}>
              <label className="definir-servicio__lote">
                <input type="checkbox" checked={elegidos.has(lote.id)} onChange={() => alternar(lote.id)} />
                <span>
                  {lote.nombre}
                  <small>{labelsDeCategorias(lote.categorias)}</small>
                </span>
                <span className="definir-servicio__cantidad">{animalesPorLote.get(lote.id) ?? 0}</span>
              </label>
            </li>
          ))}
        </ul>
      )}
    </fieldset>
  );

  return (
    <form className="definir-servicio" onSubmit={definir} noValidate>
      <header>
        <h2>Definir servicio</h2>
        <p>Las fechas vienen del ciclo. Si lo definís después del inicio planificado, arranca hoy.</p>
      </header>

      {error && (
        <p className="status-message error" role="alert">
          {error}
        </p>
      )}

      <div className="definir-servicio__campos">
        <Field.Root>
          <Field.Label>Nombre</Field.Label>
          <Input
            value={valores.nombre}
            placeholder={nombrePorDefecto}
            onChange={(e) => cambiar("nombre", e.target.value)}
          />
        </Field.Root>
        <Field.Root invalid={!!errores.fecha_inicio}>
          <Field.Label>Inicio</Field.Label>
          <FechaInput value={valores.fecha_inicio} onChange={(v) => cambiar("fecha_inicio", v)} />
          <Field.ErrorText>{errores.fecha_inicio}</Field.ErrorText>
        </Field.Root>
        <Field.Root invalid={!!errores.fecha_fin}>
          <Field.Label>Fin</Field.Label>
          <FechaInput value={valores.fecha_fin} onChange={(v) => cambiar("fecha_fin", v)} />
          <Field.HelperText>{dias !== null && dias >= 0 ? `${dias} días` : ""}</Field.HelperText>
          <Field.ErrorText>{errores.fecha_fin}</Field.ErrorText>
        </Field.Root>
      </div>

      <div className="definir-servicio__lotes">
        {grupoLotes("Vientres", vientres, "No hay lotes de vaquillas ni vacas.")}
        {grupoLotes("Toros", toros, "No hay lotes de toros.")}
      </div>

      <Field.Root>
        <Field.Label>Observaciones</Field.Label>
        <Textarea rows={2} value={valores.observaciones} onChange={(e) => cambiar("observaciones", e.target.value)} />
      </Field.Root>

      <footer className="definir-servicio__pie">
        <p className="definir-servicio__resumen" aria-live="polite">
          {elegidos.size === 0
            ? "Elegí al menos un lote de vientres. Los lotes también se pueden sumar después."
            : `Entran ${cantidadVientres} vientres y ${cantidadToros} toros${
                cantidadToros > 0 ? `: 1 toro cada ${Math.round(cantidadVientres / cantidadToros)} vientres` : ""
              }. Se toman los animales que estén en esos lotes el ${
                valores.fecha_inicio ? formatDiaMes(valores.fecha_inicio) : "día de inicio"
              }.`}
        </p>
        <div className="ciclo-barra__acciones">
          <Button variant="outline" bg="var(--panel)" onClick={onCancelar} disabled={guardando}>
            Cancelar
          </Button>
          <Button type="submit" colorPalette="brand" loading={guardando} loadingText="Definiendo…">
            Definir servicio
          </Button>
        </div>
      </footer>
    </form>
  );
}
