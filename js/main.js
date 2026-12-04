/* =========================================================
   main.js - comportamiento común del sitio
   Seguridad Total S.A.C. / ARES Seguridad Total

   Cada módulo se activa solo si encuentra sus elementos en la
   página, de modo que el mismo archivo sirve para las cinco
   páginas sin generar errores en consola.
   ========================================================= */
(() => {
  "use strict";

  const doc = document;
  const $ = (selector, contexto = doc) => contexto.querySelector(selector);
  const $$ = (selector, contexto = doc) =>
    Array.from(contexto.querySelectorAll(selector));

  // Datos de contacto de la empresa (los mismos que muestra el sitio).
  const CONTACTO = Object.freeze({
    correo: "ares@aresseguridadtotal.com",
    telefonoMarcado: "+51995623896",
    telefonoVisible: "+51 995 623 896",
  });

  doc.documentElement.classList.add("js");

  /* ---------------------------------------------------------
     1. Menú móvil
     --------------------------------------------------------- */
  function iniciarMenu() {
    const boton = $("[data-menu-toggle]");
    const menu = $("[data-menu]");
    if (!boton || !menu) return;

    const consulta = window.matchMedia("(max-width: 860px)");
    const estaAbierto = () => boton.getAttribute("aria-expanded") === "true";

    const fijarEstado = (abierto, devolverFoco = false) => {
      boton.setAttribute("aria-expanded", String(abierto));
      menu.dataset.abierto = String(abierto);
      if (!abierto && devolverFoco) boton.focus();
    };

    boton.addEventListener("click", () => fijarEstado(!estaAbierto()));

    // Escape cierra el menú y devuelve el foco al botón.
    doc.addEventListener("keydown", (evento) => {
      if (evento.key === "Escape" && estaAbierto()) fijarEstado(false, true);
    });

    // Al elegir un enlace, el menú se cierra.
    menu.addEventListener("click", (evento) => {
      if (evento.target.closest("a")) fijarEstado(false);
    });

    // Clic fuera del menú.
    doc.addEventListener("click", (evento) => {
      if (!estaAbierto()) return;
      if (menu.contains(evento.target) || boton.contains(evento.target)) return;
      fijarEstado(false);
    });

    // Al pasar a escritorio (o volver a móvil) se restablece el estado.
    consulta.addEventListener("change", () => fijarEstado(false));
  }

  /* ---------------------------------------------------------
     2. Ventanas flotantes (<dialog>)
     --------------------------------------------------------- */
  function iniciarDialogos() {
    const dialogos = $$("dialog");
    if (!dialogos.length) return;

    const soportaModal = dialogos.every(
      (d) => typeof d.showModal === "function",
    );
    const origenes = new WeakMap(); // diálogo -> elemento que lo abrió

    const abrir = (dialogo, origen) => {
      if (dialogo.open) return;
      origenes.set(dialogo, origen || doc.activeElement);
      if (soportaModal) {
        dialogo.showModal();
      } else {
        dialogo.setAttribute("open", "");
        const primero = $("button, a[href]", dialogo);
        if (primero) primero.focus();
      }
    };

    const cerrar = (dialogo) => {
      if (!dialogo.open) return;
      if (typeof dialogo.close === "function") {
        dialogo.close();
      } else {
        dialogo.removeAttribute("open");
        devolverFoco(dialogo);
      }
    };

    const devolverFoco = (dialogo) => {
      const origen = origenes.get(dialogo);
      if (
        origen &&
        typeof origen.focus === "function" &&
        doc.contains(origen)
      ) {
        origen.focus();
      }
    };

    dialogos.forEach((dialogo) => {
      // Se dispara al cerrar con Escape, botón o dialog.close().
      dialogo.addEventListener("close", () => devolverFoco(dialogo));

      // Clic sobre el fondo oscuro (el contenido interno tiene su propio padding).
      dialogo.addEventListener("click", (evento) => {
        if (evento.target === dialogo) cerrar(dialogo);
      });

      // Respaldo de Escape para navegadores sin showModal().
      dialogo.addEventListener("keydown", (evento) => {
        if (!soportaModal && evento.key === "Escape") cerrar(dialogo);
      });

      $$("[data-cerrar-dialogo]", dialogo).forEach((boton) => {
        boton.addEventListener("click", () => cerrar(dialogo));
      });
    });

    // Botones que abren un diálogo concreto por su id.
    $$("[data-abrir-dialogo]").forEach((boton) => {
      boton.addEventListener("click", () => {
        const destino = doc.getElementById(boton.dataset.abrirDialogo);
        if (destino) abrir(destino, boton);
      });
    });

    // Diálogo de detalle reutilizable (productos y servicios).
    const detalle = doc.getElementById("dialogo-detalle");
    if (!detalle) return;

    const titulo = $("[data-dialogo-titulo]", detalle);
    const cuerpo = $("[data-dialogo-cuerpo]", detalle);
    const accion = $("[data-dialogo-accion]", detalle);

    $$("[data-abrir-detalle]").forEach((boton) => {
      boton.addEventListener("click", () => {
        const item = boton.closest("[data-item]");
        const nombre = item && $("[data-item-titulo]", item);
        const contenido = item && $("[data-item-detalle]", item);
        if (!item || !nombre || !contenido || !titulo || !cuerpo) return;

        titulo.textContent = nombre.textContent.trim();
        cuerpo.replaceChildren(
          ...Array.from(contenido.cloneNode(true).childNodes),
        );
        detalle.dataset.servicio = item.dataset.servicio || "";
        abrir(detalle, boton);
      });
    });

    // En servicios, el botón de acción preselecciona el servicio en la cotización.
    if (accion) {
      accion.addEventListener("click", () => {
        const selector = $("#servicio");
        const valor = detalle.dataset.servicio;
        if (selector && valor) {
          selector.value = valor;
          selector.dispatchEvent(new Event("change", { bubbles: true }));
        }
        cerrar(detalle);
      });
    }
  }

  /* ---------------------------------------------------------
     3. Filtro del catálogo de productos
     --------------------------------------------------------- */
  function iniciarFiltro() {
    const grupo = $("[data-filtros]");
    const tarjetas = $$("[data-categoria]");
    if (!grupo || !tarjetas.length) return;

    const estado = $("[data-filtro-estado]");

    grupo.addEventListener("click", (evento) => {
      const boton = evento.target.closest("[data-filtro]");
      if (!boton) return;

      const categoria = boton.dataset.filtro;
      $$("[data-filtro]", grupo).forEach((b) => {
        b.setAttribute("aria-pressed", String(b === boton));
      });

      let visibles = 0;
      tarjetas.forEach((tarjeta) => {
        const mostrar =
          categoria === "todos" || tarjeta.dataset.categoria === categoria;
        tarjeta.hidden = !mostrar;
        if (mostrar) visibles += 1;
      });

      if (estado) {
        estado.textContent = `Mostrando ${visibles} de ${tarjetas.length} productos.`;
      }
    });
  }

  /* ---------------------------------------------------------
     4. Validación de formularios
     No existe servidor que reciba los datos: al validar, el
     formulario ofrece abrir el correo del usuario con el mensaje
     preparado. Nunca se simula un envío.
     --------------------------------------------------------- */
  const EXPRESION_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const EXPRESION_TELEFONO = /^\+?[\d\s().-]{7,20}$/;

  // Reglas por nombre de campo. Solo se aplican si el campo existe.
  const REGLAS = {
    nombre: {
      vacio: "Escribe tu nombre completo.",
      validar: (v) => v.length >= 3,
      invalido: "El nombre debe tener al menos 3 caracteres.",
    },
    correo: {
      vacio: "Escribe tu correo electrónico.",
      validar: (v) => EXPRESION_CORREO.test(v),
      invalido: "Escribe un correo válido, por ejemplo nombre@dominio.com.",
    },
    telefono: {
      vacio: "Escribe un teléfono de contacto.",
      validar: (v) => {
        const digitos = v.replace(/\D/g, "").length;
        return EXPRESION_TELEFONO.test(v) && digitos >= 7 && digitos <= 15;
      },
      invalido:
        "Escribe un teléfono válido de 7 a 15 dígitos. Puedes usar +, espacios y guiones.",
    },
    servicio: {
      vacio: "Elige un servicio de interés.",
      validar: (v) => v !== "",
      invalido: "Elige un servicio de interés.",
    },
    mensaje: {
      vacio: "Escribe tu mensaje.",
      validar: (v) => v.length >= 10,
      invalido: "El mensaje debe tener al menos 10 caracteres.",
    },
  };

  function mensajeDeError(campo) {
    const regla = REGLAS[campo.name];
    if (!regla) return "";
    const valor = campo.value.trim();
    if (valor === "") return campo.required ? regla.vacio : "";
    return regla.validar(valor) ? "" : regla.invalido;
  }

  function mostrarError(campo, texto) {
    const zonaError = doc.getElementById(`error-${campo.id}`);
    if (zonaError) zonaError.textContent = texto;
    if (texto) {
      campo.setAttribute("aria-invalid", "true");
    } else {
      campo.removeAttribute("aria-invalid");
    }
  }

  function validarCampo(campo) {
    const texto = mensajeDeError(campo);
    mostrarError(campo, texto);
    return texto === "";
  }

  function etiquetaDelServicio(formulario) {
    const selector = $('select[name="servicio"]', formulario);
    if (!selector || selector.selectedIndex < 0) return "";
    return selector.options[selector.selectedIndex].text.trim();
  }

  function construirCorreo(formulario) {
    const datos = new FormData(formulario);
    const servicio = etiquetaDelServicio(formulario);
    const base = formulario.dataset.asunto || "Mensaje desde el sitio web";
    const asunto = servicio ? `${base}: ${servicio}` : base;

    const lineas = [
      `Nombre: ${String(datos.get("nombre") || "").trim()}`,
      `Correo: ${String(datos.get("correo") || "").trim()}`,
      `Teléfono: ${String(datos.get("telefono") || "").trim()}`,
    ];
    if (servicio) lineas.push(`Servicio de interés: ${servicio}`);
    const mensaje = String(datos.get("mensaje") || "").trim();
    if (mensaje) lineas.push("", mensaje);

    return `mailto:${CONTACTO.correo}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(lineas.join("\n"))}`;
  }

  function mostrarEstado(zona, tipo, texto, enlaces = []) {
    zona.dataset.tipo = tipo;
    zona.replaceChildren(doc.createTextNode(texto));

    if (enlaces.length) {
      const contenedor = doc.createElement("span");
      contenedor.className = "enlaces-directos";
      enlaces.forEach(({ href, texto: etiqueta }, indice) => {
        if (indice > 0) contenedor.append(" · ");
        const enlace = doc.createElement("a");
        enlace.href = href;
        enlace.textContent = etiqueta;
        contenedor.append(enlace);
      });
      zona.append(contenedor);
    }
  }

  function limpiarEstado(zona) {
    zona.textContent = "";
    delete zona.dataset.tipo;
  }

  function iniciarFormularios() {
    $$("form[data-formulario]").forEach((formulario) => {
      const zonaEstado = $("[data-estado]", formulario);
      const campos = $$("input, select, textarea", formulario).filter(
        (c) => REGLAS[c.name],
      );
      if (!zonaEstado || !campos.length) return;

      // La validación nativa se sustituye por mensajes accesibles propios.
      formulario.noValidate = true;

      campos.forEach((campo) => {
        // Valida al salir del campo y corrige en vivo cuando ya había un error.
        campo.addEventListener("blur", () => {
          if (
            campo.value.trim() !== "" ||
            campo.getAttribute("aria-invalid") === "true"
          ) {
            validarCampo(campo);
          }
        });
        const evento = campo.tagName === "SELECT" ? "change" : "input";
        campo.addEventListener(evento, () => {
          if (campo.getAttribute("aria-invalid") === "true")
            validarCampo(campo);
        });
      });

      formulario.addEventListener("submit", (evento) => {
        evento.preventDefault();
        limpiarEstado(zonaEstado);

        const invalidos = campos.filter((campo) => !validarCampo(campo));

        if (invalidos.length) {
          const cantidad = invalidos.length;
          mostrarEstado(
            zonaEstado,
            "error",
            cantidad === 1
              ? "Hay 1 campo por corregir. Revisa el mensaje indicado debajo del campo."
              : `Hay ${cantidad} campos por corregir. Revisa los mensajes indicados debajo de cada campo.`,
          );
          invalidos[0].focus();
          return;
        }

        mostrarEstado(
          zonaEstado,
          "exito",
          "Los datos están completos, pero este sitio no tiene un servidor que reciba mensajes, así que todavía no se ha enviado nada. Para enviarlo, usa una de estas opciones:",
          [
            {
              href: construirCorreo(formulario),
              texto: "Abrir mi correo con el mensaje preparado",
            },
            {
              href: `tel:${CONTACTO.telefonoMarcado}`,
              texto: `Llamar al ${CONTACTO.telefonoVisible}`,
            },
          ],
        );
      });

      formulario.addEventListener("reset", () => {
        campos.forEach((campo) => mostrarError(campo, ""));
        limpiarEstado(zonaEstado);
      });
    });
  }

  /* ---------------------------------------------------------
     Arranque
     --------------------------------------------------------- */
  iniciarMenu();
  iniciarDialogos();
  iniciarFiltro();
  iniciarFormularios();
})();
