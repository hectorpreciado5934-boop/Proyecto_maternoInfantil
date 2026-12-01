"""Catálogo de entidades, indicadores y tasas con fuentes de INEGI."""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class Entity:
    code: str
    name: str
    inegi_code: str


NATIONAL_CODE = "00"

ENTITIES: tuple[Entity, ...] = (
    Entity("00", "Todo Mexico", "00"),
    Entity("01", "Aguascalientes", "01"),
    Entity("02", "Baja California", "02"),
    Entity("03", "Baja California Sur", "03"),
    Entity("04", "Campeche", "04"),
    Entity("05", "Coahuila de Zaragoza", "05"),
    Entity("06", "Colima", "06"),
    Entity("07", "Chiapas", "07"),
    Entity("08", "Chihuahua", "08"),
    Entity("09", "Ciudad de México", "09"),
    Entity("10", "Durango", "10"),
    Entity("11", "Guanajuato", "11"),
    Entity("12", "Guerrero", "12"),
    Entity("13", "Hidalgo", "13"),
    Entity("14", "Jalisco", "14"),
    Entity("15", "México", "15"),
    Entity("16", "Michoacán de Ocampo", "16"),
    Entity("17", "Morelos", "17"),
    Entity("18", "Nayarit", "18"),
    Entity("19", "Nuevo León", "19"),
    Entity("20", "Oaxaca", "20"),
    Entity("21", "Puebla", "21"),
    Entity("22", "Querétaro", "22"),
    Entity("23", "Quintana Roo", "23"),
    Entity("24", "San Luis Potosí", "24"),
    Entity("25", "Sinaloa", "25"),
    Entity("26", "Sonora", "26"),
    Entity("27", "Tabasco", "27"),
    Entity("28", "Tamaulipas", "28"),
    Entity("29", "Tlaxcala", "29"),
    Entity("30", "Veracruz de Ignacio de la Llave", "30"),
    Entity("31", "Yucatán", "31"),
    Entity("32", "Zacatecas", "32"),
)

ENTITY_BY_CODE = {entity.code: entity for entity in ENTITIES}

# El tabulado de esperanza de vida nombra al país "Estados Unidos Mexicanos".
TABULADO_ENTITY_NAMES = {NATIONAL_CODE: "Estados Unidos Mexicanos"}


def tabulado_entity_name(code: str) -> str:
    """Traduce el código de entidad al nombre usado en los tabulados del INEGI."""
    return TABULADO_ENTITY_NAMES.get(code, ENTITY_BY_CODE[code].name)


@dataclass(frozen=True)
class Indicator:
    key: str
    inegi_id: str
    name: str
    unit: str
    bank: str = "BISE"


INDICATORS: dict[str, Indicator] = {
    indicator.key: indicator
    for indicator in (
        Indicator("population", "1002000001", "Población total", "personas"),
        Indicator("births", "1002000026", "Nacimientos registrados", "nacimientos"),
        Indicator("deaths", "1002000030", "Defunciones registradas", "defunciones"),
        Indicator(
            "infant_deaths",
            "1002000034",
            "Defunciones registradas de menores de un año",
            "defunciones",
        ),
        Indicator("marriages", "1002000038", "Matrimonios", "matrimonios"),
        Indicator("divorces", "1002000039", "Divorcios", "divorcios"),
        Indicator(
            "maternal_mortality_published",
            "6300000085",
            "Razón de mortalidad materna (Catálogo Nacional de Indicadores)",
            "por cada 100 000 nacidos vivos",
        ),
        Indicator(
            "nupcialidad_published",
            "6200240505",
            "Tasa bruta de nupcialidad (Catálogo Nacional de Indicadores)",
            "por cada 1 000 habitantes",
        ),
        Indicator(
            "tmi_published",
            "6300000011",
            "Tasa de mortalidad infantil (Catálogo Nacional de Indicadores)",
            "por cada 1 000 nacidos vivos",
        ),
        Indicator(
            "tfr",
            "6207140292",
            "Tasa global de fecundidad de las mujeres de 15 a 49 años",
            "hijas e hijos por mujer",
        ),
        Indicator(
            "adolescent_fertility",
            "6207140324",
            "Tasa de fecundidad de las mujeres de 15 a 19 años",
            "por cada 1 000 mujeres de 15 a 19 años",
        ),
        Indicator(
            "adolescent_births_pct",
            "6200240470",
            "Porcentaje de nacimientos registrados de madres adolescentes",
            "%",
        ),
    )
}

LIFE_EXPECTANCY_PXQ = "Mortalidad_Mortalidad_09_b87a4bf1-9b47-442a-a5fc-ee5c65e37648"
LIFE_EXPECTANCY_KEY = "life_expectancy"
MATERNAL_MORTALITY_KEY = "maternal_mortality_published"
MATERNAL_DEATHS_KEY = "maternal_deaths"
ALL_SERIES_KEYS = tuple(INDICATORS) + (LIFE_EXPECTANCY_KEY, MATERNAL_DEATHS_KEY)

API_BASE_URL = "https://www.inegi.org.mx/app/api/indicadores/desarrolladores/jsonxml"
TABULADO_BASE_URL = "https://www.inegi.org.mx/app/tabulados/pxwebapi/api"

# "false" solicita la serie histórica completa; "true" devolvería solo el dato reciente.
INEGI_RECENT_ONLY = "false"
INEGI_BANK_FALLBACKS = ("BISE", "BIE-BISE")

SOURCE_LINKS = {
    "banco_indicadores": "https://www.inegi.org.mx/app/indicadores/",
    "api_indicadores": "https://inegi.org.mx/servicios/api-indicadores/",
    "mortalidad": "https://www.inegi.org.mx/programas/mortalidad/#tabulados",
    "natalidad": "https://www.inegi.org.mx/programas/natalidad/#tabulados",
    "cni_tmi": "https://www.snieg.mx/cni/escenario.aspx?idOrden=1.1&ind=6300000011&gen=146&d=n",
    "cni_maternal": "https://www.snieg.mx/cni/escenario.aspx?idOrden=1.1&ind=6300000085&gen=178&d=n",
}


@dataclass(frozen=True)
class InputSpec:
    key: str
    label: str
    indicator_key: str | None
    help: str


@dataclass(frozen=True)
class RateDefinition:
    id: str
    name: str
    description: str
    magnitude: float
    unit: str
    formula: str
    numerator: InputSpec | None
    denominator: InputSpec | None
    reference_key: str | None
    notes: str
    sources: tuple[str, ...]

    @property
    def chart_key(self) -> str | None:
        """Serie que se muestra como contexto histórico de la tasa."""
        if self.reference_key:
            return self.reference_key
        for spec in (self.numerator, self.denominator):
            if spec and spec.indicator_key:
                return spec.indicator_key
        return None


RATES: tuple[RateDefinition, ...] = (
    RateDefinition(
        id="mortalidad_infantil",
        name="Tasa de mortalidad infantil",
        description=(
            "Número de defunciones de niñas y niños menores de un año por cada "
            "1 000 nacidos vivos en el año de referencia."
        ),
        magnitude=1000,
        unit="por cada 1 000 nacidos vivos",
        formula="(defunciones de menores de 1 año / nacimientos registrados) × 1 000",
        numerator=InputSpec(
            "defunciones_infantiles",
            "Defunciones de menores de 1 año",
            "infant_deaths",
            "INEGI. Defunciones registradas.",
        ),
        denominator=InputSpec(
            "nacimientos", "Nacimientos registrados", "births", "INEGI. Nacimientos registrados."
        ),
        reference_key="tmi_published",
        notes=(
            "El valor de referencia del CNI usa defunciones ajustadas y nacidos vivos del SINAC; "
            "por eso puede diferir del cálculo con registros administrativos del INEGI. El cálculo "
            "con registros usa nacimientos registrados, mientras que la serie de referencia del INEGI "
            "usa nacidos vivos estimados corregidos por subregistro."
        ),
        sources=(SOURCE_LINKS["mortalidad"], SOURCE_LINKS["natalidad"], SOURCE_LINKS["cni_tmi"]),
    ),
    RateDefinition(
        id="mortalidad_materna",
        name="Razón de mortalidad materna",
        description=(
            "Defunciones de mujeres por complicaciones del embarazo, parto o puerperio "
            "por cada 100 000 nacidos vivos en el año de referencia."
        ),
        magnitude=100000,
        unit="por cada 100 000 nacidos vivos",
        formula="(defunciones maternas / nacidos vivos) × 100 000",
        numerator=InputSpec(
            "defunciones_maternas",
            "Defunciones maternas",
            MATERNAL_DEATHS_KEY,
            "Derivado del INEGI: razón publicada × nacimientos ÷ 100 000.",
        ),
        denominator=InputSpec(
            "nacimientos", "Nacidos vivos", "births", "INEGI. Nacimientos registrados."
        ),
        reference_key=MATERNAL_MORTALITY_KEY,
        notes=(
            "Es una razón, no una tasa: el numerador son mujeres y el denominador son nacidos "
            "vivos. El dato oficial usa búsqueda intencionada y reclasificación de muertes "
            "maternas; la serie derivada puede diferir de conteos administrativos directos."
        ),
        sources=(
            SOURCE_LINKS["cni_maternal"],
            SOURCE_LINKS["mortalidad"],
            SOURCE_LINKS["natalidad"],
        ),
    ),
    RateDefinition(
        id="natalidad",
        name="Tasa de natalidad",
        description="Nacimientos registrados por cada 1 000 habitantes.",
        magnitude=1000,
        unit="por cada 1 000 habitantes",
        formula="(nacimientos registrados / población total) × 1 000",
        numerator=InputSpec(
            "nacimientos", "Nacimientos registrados", "births", "INEGI. Natalidad."
        ),
        denominator=InputSpec(
            "poblacion", "Población total", "population", "INEGI. Población total."
        ),
        reference_key=None,
        notes="La población publicada en el Banco de Indicadores es una serie censal/intercensal.",
        sources=(SOURCE_LINKS["natalidad"], SOURCE_LINKS["banco_indicadores"]),
    ),
    RateDefinition(
        id="mortalidad_general",
        name="Tasa de mortalidad general",
        description="Defunciones registradas por cada 1 000 habitantes.",
        magnitude=1000,
        unit="por cada 1 000 habitantes",
        formula="(defunciones registradas / población total) × 1 000",
        numerator=InputSpec(
            "defunciones", "Defunciones registradas", "deaths", "INEGI. Mortalidad general."
        ),
        denominator=InputSpec(
            "poblacion", "Población total", "population", "INEGI. Población total."
        ),
        reference_key=None,
        notes="Incluye todas las defunciones registradas, sin ajuste por subregistro.",
        sources=(SOURCE_LINKS["mortalidad"], SOURCE_LINKS["banco_indicadores"]),
    ),
    RateDefinition(
        id="nupcialidad",
        name="Tasa de nupcialidad",
        description="Matrimonios registrados por cada 1 000 habitantes.",
        magnitude=1000,
        unit="por cada 1 000 habitantes",
        formula="(matrimonios / población total) × 1 000",
        numerator=InputSpec("matrimonios", "Matrimonios", "marriages", "INEGI. Matrimonios."),
        denominator=InputSpec(
            "poblacion", "Población total", "population", "INEGI. Población total."
        ),
        reference_key="nupcialidad_published",
        notes="Serie anual del Banco de Indicadores del INEGI.",
        sources=(SOURCE_LINKS["banco_indicadores"],),
    ),
    RateDefinition(
        id="divorcialidad",
        name="Tasa de divorcialidad",
        description="Divorcios registrados por cada 1 000 habitantes.",
        magnitude=1000,
        unit="por cada 1 000 habitantes",
        formula="(divorcios / población total) × 1 000",
        numerator=InputSpec("divorcios", "Divorcios", "divorces", "INEGI. Divorcios."),
        denominator=InputSpec(
            "poblacion", "Población total", "population", "INEGI. Población total."
        ),
        reference_key=None,
        notes="Comprende divorcios judiciales y administrativos.",
        sources=(SOURCE_LINKS["banco_indicadores"],),
    ),
    RateDefinition(
        id="fecundidad_global",
        name="Tasa global de fecundidad",
        description=(
            "Número promedio de hijas e hijos que tendría una mujer durante su vida "
            "reproductiva, según la tasa global de fecundidad publicada por el INEGI."
        ),
        magnitude=1,
        unit="hijas e hijos por mujer",
        formula="Indicador publicado por el INEGI (no se calcula con conteos simples).",
        numerator=None,
        denominator=None,
        reference_key="tfr",
        notes=(
            "La TGF es la suma de las tasas específicas de fecundidad por edad. El Banco de "
            "Indicadores solo publica el dato más reciente de esta serie; por eso la gráfica "
            "puede mostrar un único año."
        ),
        sources=(SOURCE_LINKS["banco_indicadores"],),
    ),
    RateDefinition(
        id="mortalidad_neonatal",
        name="Tasa de mortalidad neonatal",
        description=(
            "Muertes de recién nacidos durante los primeros 0 a 28 días de vida por cada "
            "1 000 nacidos vivos en el año de referencia."
        ),
        magnitude=1000,
        unit="por cada 1 000 nacidos vivos",
        formula="(defunciones neonatales de 0 a 28 días / nacidos vivos) × 1 000",
        numerator=InputSpec(
            "defunciones_neonatales",
            "Defunciones neonatales (0 a 28 días)",
            None,
            "No se dispone de un indicador directo de mortalidad neonatal en el catálogo; "
            "captura manual de las muertes neonatales del periodo.",
        ),
        denominator=InputSpec(
            "nacidos_vivos", "Nacidos vivos", "births", "INEGI. Nacimientos registrados."
        ),
        reference_key=None,
        notes=(
            "Se expresa por cada 1 000 nacidos vivos; la principal causa de muerte neonatal son "
            "las complicaciones de la prematurez."
        ),
        sources=(SOURCE_LINKS["mortalidad"], SOURCE_LINKS["natalidad"]),
    ),
    RateDefinition(
        id="mortalidad_niñez",
        name="Tasa de mortalidad en la niñez (< 5 años)",
        description=(
            "Muertes de personas menores de 5 años por cada 1 000 nacidos vivos en el año de "
            "referencia."
        ),
        magnitude=1000,
        unit="por cada 1 000 nacidos vivos",
        formula="(defunciones en menores de 5 años / nacidos vivos) × 1 000",
        numerator=InputSpec(
            "defunciones_niñez",
            "Defunciones en menores de 5 años",
            None,
            "No se dispone de un indicador desglosado por grupos de edad en el catálogo; "
            "captura manual de las defunciones registradas en menores de 5 años.",
        ),
        denominator=InputSpec(
            "nacidos_vivos", "Nacidos vivos", "births", "INEGI. Nacimientos registrados."
        ),
        reference_key=None,
        notes=(
            "Incluye muertes neonatales, de menores de un año e infantiles (de 1 a 4 años)."
        ),
        sources=(SOURCE_LINKS["mortalidad"], SOURCE_LINKS["natalidad"]),
    ),
    RateDefinition(
        id="fecundidad_adolescente",
        name="Tasa de fecundidad adolescente",
        description="Nacimientos por cada 1 000 mujeres de 15 a 19 años.",
        magnitude=1000,
        unit="por cada 1 000 mujeres de 15 a 19 años",
        formula="Indicador publicado por el INEGI (no se calcula con conteos simples).",
        numerator=None,
        denominator=None,
        reference_key="adolescent_fertility",
        notes="Introduce un valor propio para compararlo con el indicador oficial del INEGI.",
        sources=(SOURCE_LINKS["banco_indicadores"],),
    ),
    RateDefinition(
        id="esperanza_vida",
        name="Esperanza de vida al nacimiento",
        description=(
            "Años que en promedio se espera viva una persona al nacer si las tasas de "
            "mortalidad se mantuvieran constantes."
        ),
        magnitude=1,
        unit="años",
        formula="Indicador publicado por INEGI/CONAPO (tabulado interactivo).",
        numerator=None,
        denominator=None,
        reference_key=LIFE_EXPECTANCY_KEY,
        notes="El tabulado incluye total, hombres y mujeres; esta app usa el total.",
        sources=(
            "https://www.inegi.org.mx/app/tabulados/interactivos/?bd=Mortalidad&px=Mortalidad_09",
            SOURCE_LINKS["mortalidad"],
        ),
    ),
    RateDefinition(
        id="madres_adolescentes",
        name="Nacimientos de madres adolescentes",
        description="Porcentaje de nacimientos registrados con madre menor de 20 años.",
        magnitude=1,
        unit="%",
        formula="Indicador publicado por el INEGI (no se calcula con conteos simples).",
        numerator=None,
        denominator=None,
        reference_key="adolescent_births_pct",
        notes="Introduce un valor propio para compararlo con el indicador oficial del INEGI.",
        sources=(SOURCE_LINKS["natalidad"], SOURCE_LINKS["banco_indicadores"]),
    ),
)

RATE_BY_ID = {rate.id: rate for rate in RATES}
