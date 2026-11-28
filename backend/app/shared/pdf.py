"""Ayudante común para generar los PDF de los reportes (HU-M1-15).

Es el único archivo que conoce fpdf2. Los módulos arman un `DocumentoPdf` con datos puros
y lo dibujan con `renderizar`. Usa Helvetica (latin-1): cubre á, ñ, ü, ¿, ¡, « y ».
"""

from dataclasses import dataclass, field
from datetime import datetime

from fpdf import FPDF
from fpdf.enums import Align, XPos, YPos
from fpdf.fonts import FontFace

_REEMPLAZOS = str.maketrans(
    {
        "’": "'",
        "‘": "'",
        "“": '"',
        "”": '"',
        "—": "-",
        "–": "-",
        "−": "-",
    }
)
_FUENTE = "Helvetica"
_MARCA = "Sistema de gestión de restaurante"
_PIZARRA_900 = (15, 23, 42)
_PIZARRA_700 = (51, 65, 85)
_PIZARRA_500 = (100, 116, 139)
_PIZARRA_200 = (226, 232, 240)
_PIZARRA_50 = (248, 250, 252)
_AMBAR_600 = (217, 119, 6)
_AMBAR_50 = (255, 251, 235)
_BLANCO = (255, 255, 255)


@dataclass(frozen=True)
class TablaPdf:
    titulo: str
    columnas: list[str]
    filas: list[list[str]]
    anchos: list[float] | None = None
    alinear_derecha: frozenset[int] = frozenset()


@dataclass(frozen=True)
class DocumentoPdf:
    titulo: str
    periodo: str
    generado: datetime
    parrafos: list[str] = field(default_factory=list)
    tablas: list[TablaPdf] = field(default_factory=list)
    resumen: list[tuple[str, str]] = field(default_factory=list)


def normalizar_texto(texto: str) -> str:
    """Deja el texto representable en latin-1: tipografía común a ASCII y el resto a «?»."""
    reemplazado = texto.translate(_REEMPLAZOS)
    return reemplazado.encode("latin-1", errors="replace").decode("latin-1")


class _Pagina(FPDF):
    """FPDF con el pie de marca y «Página n de N» en todas las páginas."""

    def footer(self) -> None:
        self.set_draw_color(*_PIZARRA_200)
        self.set_line_width(0.2)
        self.line(self.l_margin, self.h - 16, self.w - self.r_margin, self.h - 16)
        self.set_y(-14)
        self.set_font(_FUENTE, size=8)
        self.set_text_color(*_PIZARRA_500)
        self.cell(0, 6, normalizar_texto(_MARCA), align="L", new_x=XPos.LEFT, new_y=YPos.TOP)
        self.cell(0, 6, normalizar_texto(f"Página {self.page_no()} de {{nb}}"), align="R")


def _escribir_linea(
    pdf: FPDF, texto: str, tamano: int, color: tuple[int, int, int], negrita: bool = False
) -> None:
    pdf.set_font(_FUENTE, style="B" if negrita else "", size=tamano)
    pdf.set_text_color(*color)
    pdf.multi_cell(0, 6, normalizar_texto(texto), new_x=XPos.LMARGIN, new_y=YPos.NEXT, align="L")


def _dibujar_encabezado(pdf: FPDF, documento: DocumentoPdf) -> None:
    _escribir_linea(pdf, documento.titulo, 18, _PIZARRA_900, negrita=True)
    _escribir_linea(pdf, documento.periodo, 10, _PIZARRA_500)
    _escribir_linea(pdf, f"Generado el {documento.generado:%d/%m/%Y %H:%M}", 9, _PIZARRA_500)
    pdf.ln(1)
    pdf.set_draw_color(*_AMBAR_600)
    pdf.set_line_width(0.6)
    y = pdf.get_y()
    pdf.line(pdf.l_margin, y, pdf.w - pdf.r_margin, y)
    pdf.set_y(y + 4)


def _dibujar_resumen(pdf: FPDF, resumen: list[tuple[str, str]]) -> None:
    ancho = (pdf.w - pdf.l_margin - pdf.r_margin) / len(resumen)
    alto = 16
    if pdf.get_y() + alto > pdf.h - pdf.b_margin:
        pdf.add_page()
    x0, y0 = pdf.l_margin, pdf.get_y()
    pdf.set_fill_color(*_AMBAR_50)
    pdf.set_draw_color(*_AMBAR_600)
    pdf.set_line_width(0.3)
    pdf.rect(x0, y0, ancho * len(resumen), alto, style="DF")
    for n, (etiqueta, valor) in enumerate(resumen):
        pdf.set_xy(x0 + n * ancho + 3, y0 + 2)
        pdf.set_font(_FUENTE, size=8)
        pdf.set_text_color(*_PIZARRA_500)
        pdf.cell(ancho - 6, 4, normalizar_texto(etiqueta), new_x=XPos.LEFT, new_y=YPos.NEXT)
        pdf.set_font(_FUENTE, style="B", size=12)
        pdf.set_text_color(*_PIZARRA_900)
        pdf.cell(ancho - 6, 7, normalizar_texto(valor))
    pdf.set_xy(pdf.l_margin, y0 + alto + 4)


def _dibujar_tabla(pdf: FPDF, tabla: TablaPdf) -> None:
    pdf.ln(3)
    _escribir_linea(pdf, tabla.titulo, 12, _PIZARRA_900, negrita=True)
    pdf.ln(1)
    pdf.set_font(_FUENTE, size=9)
    pdf.set_text_color(*_PIZARRA_700)
    pdf.set_draw_color(*_PIZARRA_200)
    pdf.set_line_width(0.2)
    encabezado = FontFace(emphasis="BOLD", color=_BLANCO, fill_color=_AMBAR_600)
    with pdf.table(
        first_row_as_headings=True,
        text_align="LEFT",
        col_widths=tabla.anchos,
        headings_style=encabezado,
        padding=2,
        line_height=5,
    ) as dibujo:
        for n, fila in enumerate([tabla.columnas, *tabla.filas]):
            relleno = _PIZARRA_50 if n % 2 == 0 else _BLANCO
            estilo = None if n == 0 else FontFace(fill_color=relleno)
            celdas = dibujo.row()
            for columna, celda in enumerate(fila):
                alinear = Align.R if columna in tabla.alinear_derecha else Align.L
                celdas.cell(normalizar_texto(celda), align=alinear, style=estilo)


def renderizar(documento: DocumentoPdf, comprimir: bool = True) -> bytes:
    """Dibuja el documento en A4 vertical; el encabezado de cada tabla se repite por página."""
    pdf = _Pagina(orientation="P", unit="mm", format="A4")
    pdf.set_compression(comprimir)
    pdf.alias_nb_pages()
    pdf.set_auto_page_break(auto=True, margin=20)
    pdf.add_page()
    _dibujar_encabezado(pdf, documento)
    if documento.resumen:
        _dibujar_resumen(pdf, documento.resumen)
    for parrafo in documento.parrafos:
        _escribir_linea(pdf, parrafo, 9, _PIZARRA_700)
    for tabla in documento.tablas:
        _dibujar_tabla(pdf, tabla)
    return bytes(pdf.output())


# --- Carta para el cliente (EXT-01) ---

_SERIF = "Times"
_CREMA = (255, 251, 242)
_MARRON_900 = (41, 37, 36)
_MARRON_500 = (120, 113, 108)
_AMBAR_700 = (180, 83, 9)
_AMBAR_300 = (252, 211, 77)
_MARGEN_CARTA = 30
_ALTO_RENGLON = 6.5


@dataclass(frozen=True)
class ItemCartaPdf:
    """Renglón de la carta; `precio_anterior` se dibuja tachado antes del precio vigente."""

    nombre: str
    precio: str
    descripcion: str | None = None
    etiquetas: list[str] = field(default_factory=list)
    precio_anterior: str | None = None
    notas: list[str] = field(default_factory=list)
    detalle: str | None = None


@dataclass(frozen=True)
class BloqueCartaPdf:
    """Grupo de renglones de una sección; sin título se dibuja sin subtítulo."""

    titulo: str | None
    items: list[ItemCartaPdf]


@dataclass(frozen=True)
class SeccionCartaPdf:
    nombre: str
    bloques: list[BloqueCartaPdf]


@dataclass(frozen=True)
class CartaPdf:
    marca: str
    titulo: str
    leyenda: str
    secciones: list[SeccionCartaPdf]
    aviso_vacia: str


class _PaginaCarta(FPDF):
    """Hoja color crema con doble marco ámbar y pie centrado con la marca."""

    marca = ""

    def header(self) -> None:
        self.set_fill_color(*_CREMA)
        self.rect(0, 0, self.w, self.h, style="F")
        self.set_draw_color(*_AMBAR_700)
        self.set_line_width(0.6)
        self.rect(9, 9, self.w - 18, self.h - 18)
        self.set_draw_color(*_AMBAR_300)
        self.set_line_width(0.25)
        self.rect(11.5, 11.5, self.w - 23, self.h - 23)

    def footer(self) -> None:
        self.set_y(-20)
        self.set_font(_SERIF, style="I", size=8)
        self.set_text_color(*_MARRON_500)
        pie = f"{self.marca}  ·  Página {self.page_no()} de {{nb}}"
        self.cell(0, 5, normalizar_texto(pie), align="C")


def _ornamento(pdf: FPDF, ancho: float) -> None:
    """Línea - rombo - línea centrados en el renglón actual."""
    centro = pdf.w / 2
    y = pdf.get_y() + 2
    pdf.set_draw_color(*_AMBAR_700)
    pdf.set_line_width(0.3)
    pdf.line(centro - ancho / 2, y, centro - 3, y)
    pdf.line(centro + 3, y, centro + ancho / 2, y)
    pdf.set_fill_color(*_AMBAR_700)
    rombo = ((centro, y - 1.4), (centro + 1.4, y), (centro, y + 1.4), (centro - 1.4, y))
    pdf.polygon(rombo, style="F")
    pdf.set_y(y + 3)


def _texto_centrado(
    pdf: FPDF, texto: str, estilo: str, tamano: float, color: tuple[int, int, int], alto: float
) -> None:
    pdf.set_font(_SERIF, style=estilo, size=tamano)
    pdf.set_text_color(*color)
    pdf.multi_cell(0, alto, normalizar_texto(texto), align="C", new_x=XPos.LMARGIN, new_y=YPos.NEXT)


def _dibujar_portada(pdf: FPDF, carta: CartaPdf) -> None:
    pdf.ln(4)
    _texto_centrado(pdf, carta.marca, "B", 30, _AMBAR_700, 13)
    pdf.ln(1)
    _ornamento(pdf, 70)
    _texto_centrado(pdf, carta.titulo, "I", 15, _MARRON_900, 8)
    pdf.set_font(_FUENTE, size=8)
    pdf.set_text_color(*_MARRON_500)
    pdf.cell(0, 6, normalizar_texto(carta.leyenda), align="C", new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    pdf.ln(6)


def _asegurar_espacio(pdf: FPDF, alto: float) -> None:
    if pdf.get_y() + alto > pdf.page_break_trigger:
        pdf.add_page()


def _dibujar_titulo_seccion(pdf: FPDF, nombre: str) -> None:
    _asegurar_espacio(pdf, 34)
    pdf.ln(3)
    pdf.set_char_spacing(1.5)
    _texto_centrado(pdf, nombre.upper(), "B", 14, _AMBAR_700, 8)
    pdf.set_char_spacing(0)
    _ornamento(pdf, 40)
    pdf.ln(2)


def _linea_de_puntos(pdf: FPDF, desde: float, hasta: float, y: float) -> None:
    pdf.set_draw_color(*_MARRON_500)
    pdf.set_line_width(0.25)
    pdf.set_dash_pattern(dash=0.3, gap=1.2)
    pdf.line(desde, y, hasta, y)
    pdf.set_dash_pattern()


def _dibujar_precio(pdf: FPDF, item: ItemCartaPdf, y: float) -> float:
    """Precio vigente a la derecha y, si hay, el anterior tachado. Devuelve el ancho usado."""
    precio = normalizar_texto(item.precio)
    pdf.set_font(_SERIF, style="B", size=11.5)
    pdf.set_text_color(*(_AMBAR_700 if item.precio_anterior else _MARRON_900))
    ancho = pdf.get_string_width(precio) + 2 * pdf.c_margin
    x = pdf.w - pdf.r_margin - ancho
    pdf.set_xy(x, y)
    pdf.cell(ancho, _ALTO_RENGLON, precio, align="R")
    if not item.precio_anterior:
        return ancho
    anterior = normalizar_texto(item.precio_anterior)
    pdf.set_font(_FUENTE, size=8.5)
    pdf.set_text_color(*_MARRON_500)
    ancho_anterior = pdf.get_string_width(anterior) + 2 * pdf.c_margin
    pdf.set_xy(x - ancho_anterior, y)
    pdf.cell(ancho_anterior, _ALTO_RENGLON, anterior, align="R")
    pdf.set_draw_color(*_MARRON_500)
    pdf.set_line_width(0.25)
    medio = y + _ALTO_RENGLON / 2
    pdf.line(x - ancho_anterior + pdf.c_margin, medio, x - pdf.c_margin, medio)
    return ancho + ancho_anterior


def _dibujar_renglon_principal(pdf: FPDF, item: ItemCartaPdf) -> None:
    """Nombre a la izquierda, precio a la derecha y una línea de puntos entre los dos."""
    x0, y0 = pdf.l_margin, pdf.get_y()
    ancho_precio = _dibujar_precio(pdf, item, y0)
    pdf.set_font(_SERIF, style="B", size=11.5)
    pdf.set_text_color(*_MARRON_900)
    nombre = normalizar_texto(item.nombre)
    disponible = pdf.epw - ancho_precio - 8
    ancho_nombre = pdf.get_string_width(nombre) + 2 * pdf.c_margin
    pdf.set_xy(x0, y0)
    if ancho_nombre > disponible:
        pdf.multi_cell(disponible, _ALTO_RENGLON, nombre, align="L", new_x=XPos.LMARGIN)
        return
    pdf.cell(ancho_nombre, _ALTO_RENGLON, nombre, new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    base = y0 + _ALTO_RENGLON - 1.7
    _linea_de_puntos(pdf, x0 + ancho_nombre + 1, pdf.w - pdf.r_margin - ancho_precio, base)


def _texto_del_item(
    pdf: FPDF, texto: str, fuente: tuple[str, str, float], color: tuple[int, int, int]
) -> None:
    familia, estilo, tamano = fuente
    pdf.set_font(familia, style=estilo, size=tamano)
    pdf.set_text_color(*color)
    pdf.multi_cell(pdf.epw - 30, tamano * 0.46, normalizar_texto(texto), new_x=XPos.LMARGIN)


def _dibujar_item(pdf: FPDF, item: ItemCartaPdf) -> None:
    _asegurar_espacio(pdf, 18)
    _dibujar_renglon_principal(pdf, item)
    if item.etiquetas:
        etiquetas = "  ·  ".join(etiqueta.upper() for etiqueta in item.etiquetas)
        _texto_del_item(pdf, etiquetas, (_FUENTE, "B", 7), _AMBAR_700)
    for nota in item.notas:
        _texto_del_item(pdf, nota, (_SERIF, "BI", 10), _AMBAR_700)
    if item.descripcion:
        _texto_del_item(pdf, item.descripcion, (_SERIF, "I", 10), _MARRON_500)
    if item.detalle:
        _texto_del_item(pdf, item.detalle, (_FUENTE, "", 8.5), _MARRON_900)
    pdf.ln(3.5)


def _dibujar_subtitulo(pdf: FPDF, titulo: str) -> None:
    _asegurar_espacio(pdf, 26)
    pdf.ln(1)
    pdf.set_font(_SERIF, style="I", size=12.5)
    pdf.set_text_color(*_AMBAR_700)
    texto = normalizar_texto(titulo)
    ancho = pdf.get_string_width(texto) + 2 * pdf.c_margin
    y = pdf.get_y()
    pdf.cell(ancho, 7, texto, new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    pdf.set_draw_color(*_AMBAR_300)
    pdf.set_line_width(0.3)
    pdf.line(pdf.l_margin + ancho + 1, y + 3.8, pdf.w - pdf.r_margin, y + 3.8)
    pdf.ln(2)


def renderizar_carta(carta: CartaPdf, comprimir: bool = True) -> bytes:
    """Dibuja la carta para el cliente en A4: portada, secciones en orden y sus productos."""
    pdf = _PaginaCarta(orientation="P", unit="mm", format="A4")
    pdf.marca = carta.marca
    pdf.set_compression(comprimir)
    pdf.alias_nb_pages()
    pdf.set_margins(_MARGEN_CARTA, 22, _MARGEN_CARTA)
    pdf.set_auto_page_break(auto=True, margin=26)
    pdf.add_page()
    _dibujar_portada(pdf, carta)
    if not carta.secciones:
        _texto_centrado(pdf, carta.aviso_vacia, "I", 12, _MARRON_500, 7)
    for seccion in carta.secciones:
        _dibujar_titulo_seccion(pdf, seccion.nombre)
        for bloque in seccion.bloques:
            if bloque.titulo:
                _dibujar_subtitulo(pdf, bloque.titulo)
            for item in bloque.items:
                _dibujar_item(pdf, item)
    return bytes(pdf.output())
