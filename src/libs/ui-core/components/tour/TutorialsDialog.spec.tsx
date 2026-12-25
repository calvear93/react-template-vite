import {
	cleanup,
	render,
	screen,
	waitFor,
	within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { mockMatchMedia } from '../../__mocks__/match-media.mock.ts';
import { mockPopover } from '../../__mocks__/popover.mock.ts';
import { UiProvider } from '../../theme/Ui.provider.tsx';
import { PermissionProvider } from '../permission-gate/Permission.provider.tsx';
import { type TourStep, type Tutorial } from './tour.model.ts';
import { stopTour } from './tour.start.ts';
import {
	TutorialsDialog,
	type TutorialsDialogProps,
} from './TutorialsDialog.tsx';

inChile();

const TITLE = 'Tutoriales';
const OPEN = 'Abrir';

const step = (title: string, more: Partial<TourStep> = {}): TourStep => ({
	text: 'x',
	title,
	...more,
});

const TUTORIALS: readonly Tutorial[] = [
	{
		id: 'one',
		description: 'Lo primero',
		steps: [step('A', { route: '/' }), step('B', { route: '/' })],
		title: 'Tutorial uno',
	},
	{ id: 'two', steps: [step('D')], title: 'Tutorial dos' },
	{
		id: 'three',
		permission: 'admin',
		steps: [step('E')],
		title: 'Tutorial tres',
	},
];

const Page = (props: Partial<TutorialsDialogProps>) => {
	const [isOpen, setIsOpen] = useState(false);

	return (
		<UiProvider>
			<main>
				<button onClick={() => setIsOpen(true)} type='button'>
					{OPEN}
				</button>
				<TutorialsDialog
					current={() => '/'}
					go={vi.fn()}
					load={() => Promise.resolve({ tutorials: TUTORIALS })}
					onOpenChange={setIsOpen}
					open={isOpen}
					{...props}
				/>
			</main>
		</UiProvider>
	);
};

const press = (name: string) =>
	userEvent.click(screen.getByRole('button', { name }));
const step1 = (name: string) => screen.findByRole('dialog', { name });
const offered = async () => {
	const items = await within(
		await screen.findByRole('dialog', { name: TITLE }),
	).findAllByRole('listitem');

	return items.map((item) => [
		within(item).getByRole('heading').textContent,
		...within(item)
			.getAllByRole('button')
			.map(({ textContent }) => textContent),
	]);
};
const leaveTour = async () => {
	await userEvent.keyboard('{Escape}');
	await waitFor(() =>
		expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
	);
};

describe(TutorialsDialog, () => {
	// hooks
	beforeEach(() => {
		localStorage.clear();
		mockPopover();
	});

	afterEach(async () => {
		await stopTour();
		cleanup();
		localStorage.clear();
		vi.restoreAllMocks();
	});

	// tests
	test('offers the tutorials of the person, each with its length', async () => {
		render(<Page />);
		await press(OPEN);

		await expect(offered()).resolves.toStrictEqual([
			['Tutorial uno', 'Comenzar'],
			['Tutorial dos', 'Comenzar'],
		]);
		expect(screen.getByText('2 pasos')).toBeInTheDocument();
		expect(screen.getByText('1 paso')).toBeInTheDocument();
	});

	test('offers one with a permission to whoever has it', async () => {
		render(
			<PermissionProvider can={(permission) => permission === 'admin'}>
				<Page />
			</PermissionProvider>,
		);
		await press(OPEN);

		await expect(offered()).resolves.toHaveLength(3);
	});

	test('are picked, left halfway, gone on with and done', async () => {
		render(<Page />);
		await press(OPEN);
		await offered();
		await userEvent.click(
			screen.getAllByRole('button', { name: 'Comenzar' })[0],
		);
		await step1('A');

		expect(
			screen.queryByRole('dialog', { name: TITLE }),
		).not.toBeInTheDocument();

		await press('Siguiente');
		await step1('B');
		await leaveTour();
		await press(OPEN);

		await expect(offered()).resolves.toContainEqual([
			'Tutorial uno',
			'Desde el inicio',
			'Continuar',
		]);

		await press('Continuar');
		await step1('B');
		await press('Terminar');
		await step1('¡Listo!');
		// the end offers the next one
		await press('Seguir: Tutorial dos');
		await step1('D');
		await leaveTour();
		await press(OPEN);

		await expect(offered()).resolves.toContainEqual([
			'Tutorial uno',
			'Repetir',
		]);
	});

	test('keep the progress of each application apart', async () => {
		localStorage.setItem('ui.tutorials:/a', '{"two":{"done":true}}');

		const { rerender } = render(<Page storageKey='ui.tutorials:/a' />);

		await press(OPEN);

		await expect(offered()).resolves.toContainEqual([
			'Tutorial dos',
			'Repetir',
		]);

		rerender(<Page storageKey='ui.tutorials:/b' />);

		await expect(offered()).resolves.toContainEqual([
			'Tutorial dos',
			'Comenzar',
		]);
	});

	test('start over when the browser blocks the storage, or holds something else', async () => {
		vi.spyOn(Storage.prototype, 'getItem').mockReturnValue('nope');
		vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
			throw new Error('blocked');
		});
		render(<Page />);
		await press(OPEN);
		await offered();
		await userEvent.click(
			screen.getAllByRole('button', { name: 'Comenzar' })[0],
		);

		await expect(step1('A')).resolves.toBeInTheDocument();
	});

	test('say so when they cannot be loaded, and try again at the next opening', async () => {
		const load = vi
			.fn<TutorialsDialogProps['load']>()
			.mockRejectedValueOnce(new Error('offline'))
			.mockResolvedValue({ tutorials: TUTORIALS });

		render(<Page load={load} />);
		await press(OPEN);

		await expect(
			screen.findByText('No se pudieron cargar los tutoriales'),
		).resolves.toBeInTheDocument();

		await leaveTour();
		await press(OPEN);

		await expect(offered()).resolves.toHaveLength(2);
	});

	test('say so when there is none for the person', async () => {
		render(
			<Page
				load={() => Promise.resolve({ tutorials: [TUTORIALS[2]] })}
			/>,
		);
		await press(OPEN);

		await expect(
			screen.findByText('No hay tutoriales para usted'),
		).resolves.toBeInTheDocument();
	});

	describe('the search', () => {
		const NONE = 'Ningún tutorial coincide con la búsqueda';
		const MANY: readonly Tutorial[] = [
			{
				id: 'access',
				description: 'Encuentre a la persona y elija su rol.',
				steps: [step('F', { route: '/' })],
				title: 'Dar acceso',
			},
			...TUTORIALS,
		];
		const box = () =>
			screen.getByRole<HTMLInputElement>('searchbox', {
				name: 'Buscar un tutorial',
			});
		const titles = async () => {
			const items = await offered();

			return items.map(([title]) => title);
		};
		const openMany = async () => {
			render(<Page load={() => Promise.resolve({ tutorials: MANY })} />);
			await press(OPEN);
			await offered();
		};

		test('takes the focus, and finds by the title or the description, accents and order aside', async () => {
			await openMany();

			expect(box()).toHaveFocus();

			await userEvent.keyboard('ROL persóna');

			await expect(titles()).resolves.toStrictEqual(['Dar acceso']);
			expect(screen.getByRole('status')).toHaveTextContent('1 tutorial');
			expect(
				screen
					.getAllByText(/^(?:persona|rol)$/u, { selector: 'mark' })
					.map(({ textContent }) => textContent),
			).toStrictEqual(['persona', 'rol']);
		});

		test('says so when it finds none, never offers one the person may not follow, and is cleared', async () => {
			await openMany();
			await userEvent.keyboard('tres');

			expect(screen.getByText(NONE)).toBeInTheDocument();
			expect(screen.getByRole('status')).toHaveTextContent(
				'0 tutoriales',
			);

			await press('Limpiar');

			await expect(titles()).resolves.toHaveLength(3);
			expect(screen.getByRole('status')).toBeEmptyDOMElement();
		});

		test('begins the one it found, whose end offers the first of all the others', async () => {
			await openMany();
			await userEvent.keyboard('uno');
			await press('Comenzar');
			await step1('A');
			await press('Siguiente');
			await step1('B');
			await press('Terminar');
			await step1('¡Listo!');

			expect(
				screen.getByRole('button', { name: 'Seguir: Dar acceso' }),
			).toBeInTheDocument();
		});

		test('starts empty at each opening', async () => {
			await openMany();
			await userEvent.keyboard('uno');
			await leaveTour();
			await press(OPEN);

			await expect(titles()).resolves.toHaveLength(3);
			expect(box()).toHaveValue('');
		});

		test('leaves the focus out of it on a touch screen', async () => {
			mockMatchMedia({ '(pointer: coarse)': true });
			await openMany();

			expect(box()).not.toHaveFocus();
			expect(document.body).not.toHaveFocus();
		});
	});
});
