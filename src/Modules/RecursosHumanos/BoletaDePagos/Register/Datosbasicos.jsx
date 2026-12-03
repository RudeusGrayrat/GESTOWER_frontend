import Input from "../../../../recicle/Inputs/Inputs";
import { tipoTrabajadorOptions } from "../../utils/tipoTrabajadorOptions";

const DatosBasicos = ({ form, setForm, error, colaboradores, empresas, colaboradorSeleccionado }) => {
  const empresaPrincipal = colaboradorSeleccionado?.business || "";
  const empresaEmisora = form.empresaColaborador || empresaPrincipal;
  const esCasoExcepcional = Boolean(empresaEmisora && empresaPrincipal && empresaEmisora !== empresaPrincipal);
  return (
    <div className="flex flex-wrap">
      <Input
        label="Colaborador"
        type="select"
        name="colaborador"
        options={colaboradores}
        value={form.colaborador}
        setForm={setForm}
        errorOnclick={error.colaborador}
      />
      <Input
        label="Empresa emisora"
        type="select"
        name="empresaColaborador"
        options={empresas}
        value={empresaEmisora}
        setForm={setForm}
        errorOnclick={error.empresaColaborador}
      />
      {esCasoExcepcional && (
        <div className="flex flex-col w-full px-3 py-2">
          <label className="text-sm font-medium text-amber-700">Caso excepcional: boleta fraccionada entre empresas</label>
          <textarea
            className="mt-1 min-h-20 rounded-md border px-3 py-2"
            name="motivoExcepcional"
            placeholder="Ej.: Cambio temporal de empresa del 01 al 15 del mes"
            value={form.motivoExcepcional || ""}
            onChange={(event) => setForm((prev) => ({ ...prev, motivoExcepcional: event.target.value }))}
          />
          {error.motivoExcepcional && <span className="text-sm text-red-500">Indica el motivo del caso excepcional.</span>}
        </div>
      )}
      <Input
        label="Fecha De Boleta"
        type="month"
        name="fechaBoletaDePago"
        value={form.fechaBoletaDePago}
        setForm={setForm}
        errorOnclick={error.fechaBoletaDePago}
      />
      <Input
        label="Días trabajados"
        inputMode="numeric"
        onKeyPress={(e) => {
          if (!/[0-9]/.test(e.key)) {
            e.preventDefault();
          }
        }}
        type="text"
        name="diasTrabajados"
        value={form.diasTrabajados}
        setForm={setForm}
        errorOnclick={error.diasTrabajados}
      />
      <Input
        label="Días subsidiados"
        inputMode="numeric"
        onKeyPress={(e) => {
          if (!/[0-9]/.test(e.key)) {
            e.preventDefault();
          }
        }}
        name="diasSubsidiados"
        value={form.diasSubsidiados}
        setForm={setForm}
        errorOnclick={error.diasSubsidiados}
      />
      <Input
        label="Horas trabajadas"
        inputMode="numeric"
        onKeyPress={(e) => {
          if (!/[0-9.]/.test(e.key)) {
            e.preventDefault();
          }
        }}
        type="text"
        name="horasTrabajadas"
        value={form.horasTrabajadas}
        setForm={setForm}
        errorOnclick={error.horasTrabajadas}
      />
      <Input
        label="Días no laborales"
        inputMode="numeric"
        onKeyPress={(e) => {
          if (!/[0-9]/.test(e.key)) {
            e.preventDefault();
          }
        }}
        name="diasNoLaborales"
        value={form.diasNoLaborales}
        setForm={setForm}
        errorOnclick={error.diasNoLaborales}
      />
      <Input
        label="Tipo de Trabajador"
        name="tipoTrabajador"
        type="select"
        options={tipoTrabajadorOptions}
        value={form.tipoTrabajador || "Empleado"}
        setForm={setForm}
      />
    </div>
  );
};

export default DatosBasicos;
