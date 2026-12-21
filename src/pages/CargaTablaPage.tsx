import {
  normalizarCaravana,
  esCaravanaValida,
  MENSAJE_FORMATO_CARAVANA,
} from "@/features/animales/utils/caravana";
import "@/components/ui/gestion.css";
import { Button, Input, NativeSelect, Table } from "@chakra-ui/react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { postJson } from "@/services/httpClient";
import { getAccessToken } from "@/features/auth";
import { getLotes } from "@/features/lotes/services/lotesService";
import type { LoteOption } from "@/features/lotes/types";
import { usePageState } from "@/hooks/usePageState";
import { CATEGORIAS_ANIMAL } from "@/features/animales/constants";
import { toast } from "react-toastify";
import { lecturaDeNavegacion } from "@/features/lector";
import { useBreadcrumb } from "@/components/layout/breadcrumbContexto";
import "@/features/animales/components/animales.css";

type Fila = { caravana: string; lote_id: string; categoria: string };
const vacia = (loteIdInicial = ""): Fila => ({
  caravana: "",
  lote_id: loteIdInicial,
  categoria: "",
});
// El lote no cuenta como "dato ingresado": si solo quedó precargado de una
// visita anterior desde otro potrero, está bien pisarlo con el nuevo.
const sinDatosIngresados = (fila: Fila) => !fila.caravana && !fila.categoria;

export function CargaTablaPage() {
  const { loteId: loteIdParam } = useParams<{ loteId: string }>();
  const location = useLocation();
  const [filas, setFilas] = usePageState<Fila[]>("cargaTabla.borrador", [
    vacia(),
  ]);
  const [lotes, setLotes] = useState<LoteOption[]>([]);
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);
  const navigate = useNavigate();
  const precargaAplicada = useRef(false);

  useEffect(() => {
    getLotes()
      .then(setLotes)
      .catch(() =>
        setError(
          "No se pudieron cargar los lotes. Recargá la página para reintentar.",
        ),
      );
  }, []);

  // Precarga la primera fila solo si no hay caravana/categoría cargada, para
  // no pisar datos sin guardar de otra sesión de carga en curso (el lote solo
  // no cuenta como dato ingresado: puede ser la precarga de otro potrero).
  useEffect(() => {
    if (precargaAplicada.current) return;
    precargaAplicada.current = true;
    if (filas.length !== 1 || !sinDatosIngresados(filas[0])) return;

    const lectura = lecturaDeNavegacion(location.state);
    if (loteIdParam && lectura) return; // no deberían darse juntos hoy
    if (loteIdParam) {
      if (filas[0].lote_id !== loteIdParam) setFilas([vacia(loteIdParam)]);
    } else if (lectura?.tipo === "caravana") {
      setFilas([{ ...vacia(), caravana: normalizarCaravana(lectura.codigo) }]);
    } else if (lectura?.tipo === "eid") {
      toast.info(
        `Leímos el EID ${lectura.codigo}: completá la caravana a mano, todavía no se puede precargar acá.`,
      );
    }
    // Solo debe correr una vez al montar la página.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const lote = loteIdParam
    ? lotes.find((l) => l.id === Number(loteIdParam))
    : undefined;
  useBreadcrumb(
    loteIdParam && lote
      ? [
          { label: "Potreros", to: "/potreros" },
          { label: lote.nombre, to: `/potreros/${loteIdParam}` },
          { label: "Carga manual" },
        ]
      : [],
  );
  const cambiar = (index: number, campo: keyof Fila, value: string) =>
    setFilas((prev) =>
      prev.map((f, i) =>
        i === index
          ? {
              ...f,
              [campo]: campo === "caravana" ? normalizarCaravana(value) : value,
            }
          : f,
      ),
    );
  const guardar = async (e: FormEvent) => {
    e.preventDefault();
    if (guardando) return;
    setError("");
    if (filas.some((fila) => !esCaravanaValida(fila.caravana))) {
      setError(MENSAJE_FORMATO_CARAVANA);
      return;
    }
    setGuardando(true);
    try {
      const result = await postJson<{ creados: number }, object>(
        "/animales/carga-tabla",
        {
          filas: filas.map((f) => ({
            caravana: f.caravana,
            lote_id: Number(f.lote_id),
            ...(f.categoria ? { categoria: f.categoria } : {}),
          })),
        },
        getAccessToken(),
      );
      setFilas([vacia(loteIdParam)]);
      toast.success(
        `${result.creados} animales cargados. La tanda quedó en el historial.`,
      );
      navigate("/historial");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo guardar la tanda",
      );
    } finally {
      setGuardando(false);
    }
  };
  return (
    <section className="gestion-page">
      <div className="section-header">
        <h1>Carga de animales en tabla</h1>
        {loteIdParam && (
          <Link to={`/potreros/${loteIdParam}/importar`}>
            Importar CSV o Excel
          </Link>
        )}
      </div>
      <p>
        Completá caravana y lote. La categoría se toma del lote si no elegís
        otra. Hasta 50 animales por tanda; para cargas mayores usá una planilla.
      </p>
      {error && <p role="alert">{error}</p>}
      <form onSubmit={(e) => void guardar(e)}>
        <div className="animales-table__wrapper">
          <Table.Root className="animales-table carga-manual">
            <Table.Header>
              <Table.Row>
                <Table.ColumnHeader>Caravana</Table.ColumnHeader>
                <Table.ColumnHeader>Lote</Table.ColumnHeader>
                <Table.ColumnHeader>Categoría (opcional)</Table.ColumnHeader>
                <Table.ColumnHeader>Acciones</Table.ColumnHeader>
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {filas.map((f, i) => (
                <Table.Row key={i}>
                  <Table.Cell>
                    <Input
                      aria-label={`Caravana fila ${i + 1}`}
                      required
                      aria-invalid={Boolean(
                        f.caravana && !esCaravanaValida(f.caravana),
                      )}
                      value={f.caravana}
                      maxLength={15}
                      onChange={(e) => cambiar(i, "caravana", e.target.value)}
                    />
                    {f.caravana && !esCaravanaValida(f.caravana) && (
                      <p className="status-message error" role="alert">
                        {MENSAJE_FORMATO_CARAVANA}
                      </p>
                    )}
                  </Table.Cell>
                  <Table.Cell>
                    <NativeSelect.Root>
                      <NativeSelect.Field
                        aria-label={`Lote fila ${i + 1}`}
                        aria-required="true"
                        value={f.lote_id}
                        onChange={(e) => cambiar(i, "lote_id", e.target.value)}
                      >
                        <option value="">Elegir lote</option>
                        {lotes
                          .filter((l) => l.activo)
                          .map((l) => (
                            <option key={l.id} value={l.id}>
                              {l.nombre}
                            </option>
                          ))}
                      </NativeSelect.Field>
                      <NativeSelect.Indicator />
                    </NativeSelect.Root>
                  </Table.Cell>
                  <Table.Cell>
                    <NativeSelect.Root>
                      <NativeSelect.Field
                        aria-label={`Categoría fila ${i + 1}`}
                        value={f.categoria}
                        onChange={(e) =>
                          cambiar(i, "categoria", e.target.value)
                        }
                      >
                        <option value="">La del lote</option>
                        {CATEGORIAS_ANIMAL.map((c) => (
                          <option value={c.value} key={c.value}>
                            {c.label}
                          </option>
                        ))}
                      </NativeSelect.Field>
                      <NativeSelect.Indicator />
                    </NativeSelect.Root>
                  </Table.Cell>
                  <Table.Cell>
                    <Button
                      colorPalette="brand"
                      variant="outline"
                      type="button"
                      disabled={filas.length === 1 || guardando}
                      onClick={() =>
                        setFilas((prev) =>
                          prev.filter((_, index) => index !== i),
                        )
                      }
                    >
                      Quitar fila {i + 1}
                    </Button>
                  </Table.Cell>
                </Table.Row>
              ))}
            </Table.Body>
          </Table.Root>
        </div>
        <div className="gestion-filter">
          <Button
            colorPalette="brand"
            variant="outline"
            type="button"
            disabled={filas.length >= 50 || guardando}
            onClick={() => setFilas((prev) => [...prev, vacia(loteIdParam)])}
          >
            + Agregar fila
          </Button>
          <Button
            colorPalette="brand"
            variant="solid"
            type="submit"
            disabled={guardando}
          >
            {guardando
              ? "Guardando…"
              : `Guardar tanda de ${filas.length} animales`}
          </Button>
        </div>
      </form>
    </section>
  );
}
