import { describe, expect, test } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { type CommandAction, groupActions } from './command-palette.model.ts';

inChile();

const ACTIONS: CommandAction[] = [
	{ id: 'home', group: 'Páginas', keywords: ['inicio'], label: 'Panel' },
	{ id: 'new', label: 'Nueva denuncia' },
	{
		id: 'workers',
		description: 'Por RUT o nombre',
		group: 'Páginas',
		label: 'Trabajadores',
	},
	{ id: 'help', group: 'Ayuda', label: 'Guía de uso' },
];

const ids = (query: string) =>
	groupActions(ACTIONS, query).map((group) => [
		group.label,
		group.start,
		group.actions.map((action) => action.id),
	]);

describe(groupActions, () => {
	// tests
	test('puts the actions without a group first, then each heading as it first appears', () => {
		expect(ids('')).toStrictEqual([
			[undefined, 0, ['new']],
			['Páginas', 1, ['home', 'workers']],
			['Ayuda', 3, ['help']],
		]);
	});

	test('finds by name, description and keywords, every word, accents and case aside', () => {
		expect(ids('INICIO')).toStrictEqual([['Páginas', 0, ['home']]]);
		expect(ids('rut trabajadores')).toStrictEqual([
			['Páginas', 0, ['workers']],
		]);
		expect(ids('guia')).toStrictEqual([['Ayuda', 0, ['help']]]);
		expect(ids('nada')).toStrictEqual([]);
	});
});
