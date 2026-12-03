import { useDispatch, useSelector } from "react-redux";
import CardPlegable from "../../../../recicle/Divs/CardPlegable";
import Input from "../../../../recicle/Inputs/Inputs";
import { useCallback, useEffect, useMemo, useState } from "react";
import useValidation from "./validateEnviar";
import ListEnvio from "./ListEnvio";
import ButtonOk from "../../../../recicle/Buttons/Buttons";
import dayjs from "dayjs";
import { useAuth } from "../../../../context/AuthContext";
import renderDoc from "./renderDoc";
import PopUp from "../../../../recicle/popUps";
import axios from "../../../../api/axios";
import {
  getBusiness,
  getDatosContables,
} from "../../../../redux/modules/Recursos Humanos/actions";
import useSendMessage from "../../../../recicle/senMessage";
import { obtenerConceptoBoleta } from "../utils/conceptoBoleta";
import { obtenerNombreEmpresaBoleta } from "../utils/nombreEmpresa";
import { obtenerSituacionTrabajador } from "../utils/situacionTrabajador";
import { imagenTransparente } from "../../../../utils/imagenTransparente";

const Enviar = () => {
  const [deshabilitar, setDeshabilitar] = useState(false);
  const dispatch = useDispatch();
  const { enviarBoletasDePago } = useAuth();
  const [form, setForm] = useState({
    empresa: "",
    fechaBoletaDePago: "",
  });
  const [allBoletas, setAllBoletas] = useState([]);
  const datosContables = useSelector(
    (state) => state.recursosHumanos.datosContables
  );
  const sendMessage = useSendMessage();
  useEffect(() => {
    if (datosContables.length === 0) dispatch(getDatosContables());
  }, [dispatch]);
  const business = useSelector((state) => state.recursosHumanos?.business);
  useEffect(() => {
    if (business.length === 0) {
      dispatch(getBusiness());
    }
  }, [dispatch]);
  console.log("BUSINESS EN ENVIAR", business);
  const businessName = business?.map((item) => item.razonSocial);
  console.log("BUSINESSNAME EN ENVIAR", businessName);

  const { error, validateForm } = useValidation();

  const [boletasFiltrado, setBoletasFiltrado] = useState([]);

  const fetchData = useCallback(
    async (page = 0, limit = 10, search = "") => {
      if (!form.empresa || !form.fechaBoletaDePago) {
        return { data: [], total: 0 };
      }
      const response = await axios.get("/getBoletaDePagoByParams", {
        params: {
          page,
          limit,
          search,
          empresa: form.empresa,
          fechaBoletaDePago: dayjs(form.fechaBoletaDePago).format("MM/YYYY"),
        },
      });
      return {
        data: response.data?.data,
        total: response.data?.total,
      };
    },
    [form.empresa, form.fechaBoletaDePago]
  );
  const fetchAllEmployees = useCallback(async () => {
    if (!form.empresa || !form.fechaBoletaDePago) return [];

    try {
      const response = await axios.get("/getBoletaDePagoByParams", {
        params: {
          empresa: form.empresa,
          fechaBoletaDePago: dayjs(form.fechaBoletaDePago).format("MM/YYYY"),
          page: 0,
          limit: 100000, // para traer todo
        },
      });
      setAllBoletas(response.data?.data);
    } catch (error) {
      sendMessage(error.message || error, "Error");
    }
  }, [form.empresa, form.fechaBoletaDePago]);
  useEffect(() => {
    if (!fetchAllEmployees) return; // Si no se pasa fetchData, no hace nada.
    fetchAllEmployees();
  }, [form.empresa, form.fechaBoletaDePago, fetchAllEmployees]);

  const enviarCorreo = async (arrayBoletas) => {
    await setDeshabilitar(true);
    try {
      sendMessage("Enviando Correo...", "Espere");
      const formIsValide = validateForm(form);
      if (formIsValide) {
        if (!arrayBoletas || arrayBoletas.length === 0) {
          sendMessage("No hay boletas disponibles", "Error");
          return;
        }
        const transformData = (data) => {
          const ingresos = data.remuneraciones.map((remuneracion, index) => {
            return {
              isFirst: index === 0,
              codigo: remuneracion.datosContables,
              concepto: obtenerConceptoBoleta(remuneracion, datosContables),
              tipo: "INGRESOS",
              monto: parseFloat(remuneracion.monto),
            };
          });
          const descuentos = data.descuentosAlTrabajador.map((descuento, index) => {
            return {
              isFirst: index === 0,
              codigo: descuento.datosContables,
              concepto: obtenerConceptoBoleta(descuento, datosContables),
              tipo: "APORTES DEL TRABAJADOR",
              monto: parseFloat(descuento.monto),
            };
          });
          const aportes = data.aportacionesDelEmpleador.map((aporte) => {
            return {
              codigo: aporte.datosContables,
              concepto: obtenerConceptoBoleta(aporte, datosContables),
              monto: parseFloat(aporte.monto),
            };
          });
          const totalIngresos = ingresos.reduce(
            (sum, ingreso) => sum + ingreso.monto,
            0
          );
          const totalDescuentos = descuentos.reduce(
            (sum, descuento) => sum + descuento.monto,
            0
          );
          // La empresa de la boleta es histórica: puede diferir de la empresa
          // actual del colaborador en casos de planilla fraccionada.
          const findBusiness = data.empresaColaborador || business.find((b) => b.razonSocial === data.colaborador.business);
          const total = parseFloat((totalIngresos - totalDescuentos).toFixed(2));
          const suspensiones = (data.suspensionesLaborales || []).map((suspension) => ({
            tipoSuspension: suspension.tipoSuspension || "NINGUNA",
            motivoSuspension: suspension.motivoSuspension || "NINGUNA",
            diasSuspension: parseInt(suspension.diasSuspension) || 0,
          }));
          const formattedData = {
            ruc_empresa: findBusiness?.ruc || "",
            razonSocial_empresa: findBusiness?.razonSocial || "",
            nombre_empresa: obtenerNombreEmpresaBoleta(findBusiness?.razonSocial),
            logo_empresa: findBusiness?.logo || imagenTransparente,
            logo_encabezado: findBusiness?.logo || imagenTransparente,
            firma: findBusiness?.representative?.signature || imagenTransparente,
            fechaBoletaDePago: data.fechaBoletaDePago,
            situacionEspecial:
              data.situacionEspecial || data.colaborador?.situacionEspecial || "NINGUNA",
            tipoD: data.colaborador.documentType,
            numeroD: data.colaborador.documentNumber,
            colaborador: data.colaborador.lastname + " " + data.colaborador.name,
            situacion: obtenerSituacionTrabajador(
              data.situacionTrabajador || data.colaborador?.state
            ),
            codigoSpp: data.codigoSpp || data.colaborador?.codigoSpp || "",
            ingreso: data.colaborador.dateStart,
            regimen: data.colaborador.regimenPension,
            días: parseInt(data.diasTrabajados) || 0,
            horas: parseInt(data.horasTrabajadas) || 0,
            tipoT: data.tipoTrabajador || data.colaborador?.tipoTrabajador || "Empleado",
            noLaborados: parseInt(data.diasNoLaborales) || 0,
            diasSubsidiados: parseInt(data.diasSubsidiados) || 0,
            suspensiones,
            tipoSuspension: suspensiones.map((item) => item.tipoSuspension).join("\n"),
            motivoSuspension: suspensiones.map((item) => item.motivoSuspension).join("\n"),
            diasSuspension: suspensiones.map((item) => item.diasSuspension).join("\n"),
            ingresos,
            descuentos,
            aportes,
            total: total,
          };

          return formattedData;
        };

        const datosBoleta = arrayBoletas.map((item) => {
          const dataFull = transformData(item)
          return {
            dataDocx: dataFull,
            email: item.colaborador.email,
            fechaBoletaDePago: item.fechaBoletaDePago,
            empresa: item.empresaColaborador?.razonSocial || item.colaborador.business,
            colaborador:
              item.colaborador.lastname + " " + item.colaborador.name,
            boletaId: item._id,
          };
        });

        const response = await enviarBoletasDePago({
          datosBoleta: datosBoleta,
          business: form.empresa,
        });
        if (!response)
          return sendMessage("Error al generar la boleta", "Error");
        sendMessage(response, "Ok");
      } else {
        sendMessage("Complete los campos", "Error");
      }
    } catch (error) {
      sendMessage(error, "Error");
    }
  };

  return (
    <div>
      <PopUp deshabilitar={deshabilitar} />
      <CardPlegable title="Datos de Envío">
        <div className="flex">
          <Input
            label="Empresa"
            options={businessName}
            type="select"
            name="empresa"
            value={form.empresa}
            setForm={setForm}
            errorOnclick={error.empresa}
          />
          <Input
            label="Fecha De Boleta"
            type="month"
            name="fechaBoletaDePago"
            value={form.fechaBoletaDePago}
            setForm={setForm}
            errorOnclick={error.fechaBoletaDePago}
          />
          <ButtonOk
            styles={" flex flex-col justify-end h-20 mx-4 py-3 "}
            onClick={() => enviarCorreo(allBoletas)}
            children="Enviar a todos"
            type="ok"
          />
        </div>
      </CardPlegable>
      <CardPlegable title="Tabla de Envíos">
        <ListEnvio
          key={`${form.empresa}-${form.fechaBoletaDePago}`}
          fetchData={fetchData}
          enviarCorreo={enviarCorreo}
        />
      </CardPlegable>
    </div>
  );
};

export default Enviar;
