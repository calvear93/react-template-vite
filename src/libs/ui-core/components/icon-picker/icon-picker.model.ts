import { type IconName } from '../../icon/icon.registry.ts';
import { fold } from '../../internal/fold.ts';
import { hasWords, searchWords } from '../../internal/search.ts';

/** An icon that can be chosen, and its texts: its name, a comma, other words it is found by. */
type CatalogIcon = readonly [name: IconName, en: string, es: string];

/**
 * The icons of the kit a person can give to something of theirs, by what they are about.
 * Those that only make sense on a control (arrows, close, sort) are not here.
 */
export const ICON_CATALOG = {
	communication: [
		['mail', 'Mail', 'Correo'],
		['message-circle', 'Message', 'Mensaje, chat'],
		['phone', 'Phone', 'Teléfono'],
		['bell', 'Notification, bell', 'Notificación, campana'],
		['send', 'Send', 'Enviar'],
		['inbox', 'Inbox', 'Bandeja de entrada'],
	],
	data: [
		['chart-column', 'Bar chart', 'Gráfico de barras'],
		['chart-line', 'Line chart', 'Gráfico de líneas'],
		['database', 'Database', 'Base de datos'],
		['server', 'Server', 'Servidor'],
		['monitor', 'Screen, computer', 'Pantalla, computador'],
		['link', 'Link', 'Enlace'],
	],
	health: [
		['health', 'Heart rate, cardiology', 'Pulso, cardiología'],
		['heart', 'Heart', 'Corazón'],
		['activity', 'Vital signs', 'Signos vitales, actividad'],
		['stethoscope', 'Stethoscope, doctor', 'Estetoscopio, médico'],
		['hospital', 'Hospital, clinic', 'Hospital, clínica'],
		['ambulance', 'Ambulance, emergency', 'Ambulancia, urgencia'],
		['briefcase-medical', 'First aid kit', 'Botiquín, primeros auxilios'],
		['syringe', 'Syringe, vaccine', 'Jeringa, vacuna'],
		['pill', 'Pill, drug', 'Píldora, fármaco medicamento'],
		[
			'pill-bottle',
			'Medicine bottle, pharmacy',
			'Frasco de medicamento, farmacia',
		],
		['tablets', 'Tablets', 'Comprimidos'],
		['bandage', 'Bandage, wound', 'Parche, vendaje curación'],
		['thermometer', 'Thermometer, fever', 'Termómetro, fiebre temperatura'],
		['droplet', 'Drop of blood', 'Gota de sangre'],
		['droplets', 'Fluids', 'Fluidos, gotas'],
		['brain', 'Brain, neurology', 'Cerebro, neurología'],
		['bone', 'Bone, orthopedics', 'Hueso, traumatología'],
		['tooth', 'Tooth, dentist', 'Diente, odontología'],
		['eye', 'Eye, ophthalmology', 'Ojo, oftalmología'],
		['ear', 'Ear', 'Oído, otorrino'],
		['baby', 'Baby, pediatrics maternity', 'Bebé, pediatría maternidad'],
		['person-standing', 'Body', 'Cuerpo, persona de pie'],
		[
			'accessibility',
			'Accessibility, rehabilitation',
			'Accesibilidad, rehabilitación',
		],
		['hand-heart', 'Care', 'Cuidado'],
		['bed', 'Ward bed, admission', 'Cama doble, hospitalización'],
		['bed-single', 'Bed', 'Cama, camilla'],
		['microscope', 'Microscope, laboratory', 'Microscopio, laboratorio'],
		[
			'test-tube',
			'Test tube, laboratory',
			'Tubo de ensayo, laboratorio examen',
		],
		['flask-conical', 'Flask, laboratory', 'Matraz, laboratorio'],
		['dna', 'DNA, genetics', 'ADN, genética'],
		[
			'radiation',
			'Radiation, x-ray imaging',
			'Radiación, rayos imagenología',
		],
		['biohazard', 'Biohazard', 'Riesgo biológico'],
		['scan-heart', 'Heart scan', 'Ecografía cardíaca'],
		['scan-line', 'Scanner', 'Escáner, tomografía'],
		['clipboard', 'Orders', 'Indicaciones, orden'],
		['clipboard-check', 'Checkup', 'Control, pauta'],
		['clipboard-plus', 'Medical record', 'Ficha clínica'],
		['file-heart', 'Health report', 'Informe de salud'],
		['shield-plus', 'Prevention, health insurance', 'Prevención, seguro'],
	],
	office: [
		['company', 'Company, building', 'Empresa, edificio'],
		['folder', 'Folder', 'Carpeta, archivo'],
		['document', 'Document', 'Documento'],
		['certificate', 'Certificate', 'Certificado'],
		['book-open', 'Book, manual', 'Libro, manual lectura'],
		['paperclip', 'Attachment', 'Adjunto, clip'],
		['calendar', 'Calendar', 'Calendario'],
		['calendar-check', 'Appointment', 'Cita, agenda'],
		['clock', 'Clock, time', 'Reloj, hora'],
		['credit-card', 'Card, payment', 'Tarjeta, pago'],
		['printer', 'Printer', 'Impresora'],
		['package', 'Package, stock', 'Paquete, bodega insumos'],
		['wrench', 'Tool, maintenance', 'Herramienta, mantención'],
	],
	other: [
		['home', 'Home', 'Inicio, casa'],
		['location', 'Place', 'Ubicación, lugar mapa'],
		['star', 'Star', 'Estrella'],
		['flag', 'Flag', 'Bandera'],
		['pin', 'Pin', 'Chinche, fijar'],
		['key', 'Key', 'Llave, clave'],
		['lock', 'Lock', 'Candado, privado'],
		['shield', 'Shield, security', 'Escudo, seguridad'],
		['settings', 'Settings', 'Configuración, engranaje'],
		['sun', 'Sun', 'Sol'],
		['moon', 'Moon', 'Luna'],
	],
	people: [
		['user', 'Person', 'Persona'],
		['users', 'People, team', 'Personas, equipo'],
		['user-check', 'Approved person', 'Persona aprobada'],
		['id-card', 'ID card', 'Credencial, identificación'],
		['training', 'Training, education', 'Capacitación, educación'],
	],
} as const satisfies Record<string, readonly CatalogIcon[]>;

export type IconCategory = keyof typeof ICON_CATALOG;

/** The categories, in the order they are offered. */
export const ICON_CATEGORIES = [
	'health',
	'people',
	'office',
	'communication',
	'data',
	'other',
] as const satisfies readonly IconCategory[];

/** An icon as the picker shows it. */
export interface IconChoice {
	label: string;
	name: IconName;
}

const labelOf = (text: string) => text.split(',', 1)[0];

/**
 * The icons of a category that match what was typed, without minding accents.
 *
 * @param category - the category; all of them without one
 * @param search - what was typed, in English or in Spanish
 * @param isSpanish - whether they are named in Spanish
 *
 * @returns the icons, in the order of the catalogue
 */
export const findIcons = (
	category: IconCategory | undefined,
	search: string,
	isSpanish: boolean,
): IconChoice[] => {
	const words = searchWords(search);

	return (category ? [category] : ICON_CATEGORIES)
		.flatMap((name): readonly CatalogIcon[] => ICON_CATALOG[name])
		.filter(([name, en, es]) =>
			hasWords(fold(`${name} ${en} ${es}`), words),
		)
		.map(([name, en, es]): IconChoice => ({
			label: labelOf(isSpanish ? es : en),
			name,
		}));
};
