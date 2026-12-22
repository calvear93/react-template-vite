import {
	Chip,
	Combobox,
	Field,
	MultiSelect,
	PeoplePicker,
	SearchSelect,
	Select,
	shortName,
	TreeSelect,
	useLocale,
} from '#libs/ui-core';
import { useState } from 'react';
import {
	DEMO_CITIES,
	DEMO_PEOPLE,
	type DemoCity,
	type DemoPerson,
	ICD10,
	loadChapter,
} from '../../catalog.fixture.ts';
import { Example } from '../../components/example/Example.tsx';
import styles from './lists.examples.module.css';

/** A text without accents, in lower case: what a search compares. */
const fold = (text: string) =>
	text.normalize('NFD').replaceAll(/\p{M}/gu, '').toLowerCase();

const findCities = (query: string) => {
	const sought = fold(query);

	return DEMO_CITIES.filter((city) => fold(city.name).includes(sought));
};

/** A search that takes its time, as a real one does; “error” fails. */
const findPeople = async (query: string, signal: AbortSignal) => {
	const sought = fold(query);
	// a plain Promise: Promise.withResolvers is newer than the browser floor
	await new Promise<void>((resolve) => {
		const timer = setTimeout(resolve, 350);

		signal.addEventListener(
			'abort',
			() => {
				clearTimeout(timer);
				resolve();
			},
			{ once: true },
		);
	});

	if (sought === 'error') throw new Error('Demo: the search failed');

	return DEMO_PEOPLE.filter((person) =>
		fold(`${person.name} ${person.email}`).includes(sought),
	);
};

/** The cities of the demo under their region: what a grouped list takes. */
const CITY_GROUPS = [
	{ label: 'Americas', prefix: 'AM' },
	{ label: 'Europe', prefix: 'EU' },
	{ label: 'Asia-Pacific', prefix: 'AP' },
].map(({ label, prefix }) => ({
	label,
	options: DEMO_CITIES.filter(({ code }) => code.startsWith(prefix)).map(
		({ code, name }) => ({ label: name, value: code }),
	),
}));

const STATES = [
	{
		label: 'In progress',
		options: [
			{ label: 'Open', value: 'open' },
			{ label: 'In review', value: 'review' },
			{ label: 'Waiting for documents', value: 'pending' },
		],
	},
	{
		label: 'Finished',
		options: [
			{ label: 'Closed', value: 'closed' },
			{ disabled: true, label: 'Voided', value: 'void' },
		],
	},
];

/** The roles of a user, each with its code: what a compact select shows. */
const ROLES = [
	{
		badge: { text: 'ADM', tone: 'info' as const },
		label: 'Administrator (every module)',
		value: 'admin',
	},
	{
		badge: { text: 'ED', tone: 'success' as const },
		label: 'Editor (writes, does not approve)',
		value: 'editor',
	},
	{
		badge: { text: 'RO', tone: 'neutral' as const },
		label: 'Reader (sees, does not write)',
		value: 'reader',
	},
];

/** The cities as offices, their airport code as the badge. */
const OFFICES = DEMO_CITIES.map(({ code, name }) => ({
	badge: { text: code.slice(3) },
	label: `${code.slice(3)} · ${name}`,
	value: code,
}));

export const BadgesExample = () => (
	<Example
		note='An option (or the placeholder) may carry a badge: a short code ahead of its label. With compact the field shows closed only the badges (a MultiSelect at most three and a «+N»), the labels in its tooltip and for screen readers: for a narrow column of a table. Its list shows badge and label.'
		title='Select and MultiSelect: badges and compact'
	>
		<Field label='Role'>
			<Select
				compact
				defaultValue='admin'
				name='role'
				options={ROLES}
				placeholder={{
					badge: { text: 'NO' },
					label: 'No role (sees nothing)',
				}}
			/>
		</Field>
		<Field label='Offices'>
			<MultiSelect
				compact
				defaultValue={['AM-NYC', 'EU-LON']}
				name='offices'
				options={OFFICES}
				placeholder={{ badge: { text: 'All' }, label: 'Every office' }}
				searchable
			/>
		</Field>
		<Field label='Offices (many)'>
			<MultiSelect
				compact
				defaultValue={OFFICES.slice(0, 5).map(({ value }) => value)}
				name='offices-many'
				options={OFFICES}
			/>
		</Field>
		<Field label='Role (with its label)'>
			<Select defaultValue='editor' name='role-full' options={ROLES} />
		</Field>
	</Example>
);

export const SelectsExample = () => {
	const [city, setCity] = useState('');
	const [cities, setCities] = useState<readonly string[]>([]);

	return (
		<>
			<Example
				layout='columns'
				note='One option of a long list the application already has: the field opens its list with a search box, accents aside. The groups are only headings.'
				title='SearchSelect'
			>
				<Field hint='Type to filter the list' label='City'>
					<SearchSelect
						clearable
						name='city'
						onValueChange={setCity}
						options={CITY_GROUPS}
						value={city}
					/>
				</Field>
				<Field label='Status of the report'>
					<SearchSelect
						defaultValue='review'
						name='state'
						options={STATES}
					/>
				</Field>
				<p className={styles.status} role='status'>
					{city ? `Code of the city: ${city}` : 'No city chosen'}
				</p>
			</Example>

			<Example
				layout='columns'
				note='Several options at once. Closed, it says what was chosen in one line and how many they are: the field does not grow. A group does not select its options. With searchable it adds a search box.'
				title='MultiSelect'
			>
				<Field label='Statuses'>
					<MultiSelect
						defaultValue={['open', 'review']}
						name='states'
						options={STATES}
					/>
				</Field>
				<Field hint='With a search box' label='Cities'>
					<MultiSelect
						name='cities'
						onValueChange={setCities}
						options={CITY_GROUPS}
						placeholder='All the cities'
						searchable
						value={cities}
					/>
				</Field>
				<p className={styles.status} role='status'>
					{cities.length === 0
						? 'No cities chosen'
						: `Cities chosen: ${cities.length}`}
				</p>
			</Example>
		</>
	);
};

const PeopleExample = () => {
	const { locale } = useLocale();
	const [owner, setOwner] = useState<DemoPerson | null>(null);
	const [team, setTeam] = useState<readonly DemoPerson[]>([]);

	return (
		<>
			<div className={styles.stack}>
				<Field
					hint='At least 3 letters of the name or the email. Try “error”.'
					label='Person in charge'
					required
				>
					<PeoplePicker
						name='owner'
						onValueChange={setOwner}
						search={findPeople}
					/>
				</Field>
				<p className={styles.status} role='status'>
					{owner ? `In charge: ${owner.email}` : 'Nobody in charge'}
				</p>
			</div>

			<div className={styles.stack}>
				<Field
					hint='Each person picked is added to the list'
					label='Add to the team'
				>
					<PeoplePicker
						clearOnPick
						onValueChange={(person) => {
							if (person && !team.includes(person))
								setTeam([...team, person]);
						}}
						search={findPeople}
					/>
				</Field>
				<ul aria-label='Team' className={styles.team}>
					{team.map((person) => (
						<li key={person.email}>
							<Chip
								onRemove={() =>
									setTeam(
										team.filter(
											(other) => other !== person,
										),
									)
								}
							>
								{shortName(person.name, {}, locale)}
							</Chip>
						</li>
					))}
				</ul>
			</div>
		</>
	);
};

export const ComboboxExample = () => {
	const [city, setCity] = useState<DemoCity | null>(null);

	return (
		<Example
			layout='columns'
			note='Searches among many options while it is typed in. The focus never leaves the box: the arrows go through the list, Enter picks, Escape closes only the list.'
			title='Combobox'
		>
			<div className={styles.stack}>
				<Field hint='At least 2 letters' label='City'>
					<Combobox
						getKey={(item) => item.code}
						getLabel={(item) => item.name}
						name='city'
						onValueChange={setCity}
						search={findCities}
					/>
				</Field>
				<p className={styles.status} role='status'>
					{city ? `City code: ${city.code}` : 'No city picked'}
				</p>
			</div>
		</Example>
	);
};

export const PeoplePickerExample = () => (
	<Example
		layout='columns'
		note='A Combobox of people: the initials, the name with what was searched standing out, the email and a detail (a team, an ID). It keeps who is picked, or with clearOnPick adds people to a list.'
		title='PeoplePicker'
	>
		<PeopleExample />
	</Example>
);

export const TreeSelectExample = () => (
	<Example
		layout='columns'
		note='A node of a hierarchy in a field: the tree opens under it, with a search that keeps what matches with what is above it. With checkable several are checked and the field names the topmost.'
		title='TreeSelect'
	>
		<Field label='Diagnosis'>
			<TreeSelect
				clearable
				loadChildren={loadChapter}
				name='diagnosis'
				nodes={ICD10}
				searchable
			/>
		</Field>
		<Field label='Chapters'>
			<TreeSelect
				checkable
				loadChildren={loadChapter}
				name='chapters'
				nodes={ICD10}
			/>
		</Field>
	</Example>
);
