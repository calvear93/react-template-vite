import { Tree } from '#libs/ui-core';
import { useState } from 'react';
import { ICD10, loadChapter } from '../../catalog.fixture.ts';
import { Example } from '../../components/example/Example.tsx';

/** Tree: one node chosen, and boxes checked with a level that loads when it opens. */
export const TreeExample = () => {
	const [code, setCode] = useState<string | null>('S33');

	return (
		<Example
			layout='columns'
			note='A hierarchy that opens in place, one Tab stop: ↑ ↓ move, → opens or goes in, ← closes or goes up, * opens the siblings and a letter goes to the next one starting with it. selectable picks one; checkable checks several, a parent partly. A level with hasChildren loads when it opens.'
			title='Tree'
		>
			<Tree
				defaultExpanded={['S00-T98', 'S30-S39']}
				label='ICD-10 chapters'
				loadChildren={loadChapter}
				nodes={ICD10}
				onValueChange={setCode}
				selectable
				value={code}
			/>
			<Tree
				checkable
				label='Filter by chapter'
				loadChildren={loadChapter}
				nodes={ICD10}
			/>
		</Example>
	);
};
