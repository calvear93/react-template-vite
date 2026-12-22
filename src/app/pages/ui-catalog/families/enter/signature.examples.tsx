import { Button, Field, SignaturePad, toast } from '#libs/ui-core';
import { useState } from 'react';
import { Example } from '../../components/example/Example.tsx';

export const SignaturePadExample = () => {
	const [signature, setSignature] = useState<string | null>(null);
	const [signatureError, setSignatureError] = useState<string>();

	return (
		<Example
			layout='stack'
			note='Sign with the mouse, the pen or the finger; «Type» takes it with the keyboard. It sends a PNG (dark ink, transparent background) and, inside a Field, takes its label and its error.'
			title='SignaturePad'
		>
			<form
				aria-label='Informed consent'
				noValidate
				onSubmit={(event) => {
					event.preventDefault();

					if (!signature) {
						setSignatureError(
							'The signature of the patient is missing: draw it or type the name.',
						);

						return;
					}

					setSignatureError(undefined);
					toast('Signature saved (example)', { tone: 'success' });
				}}
			>
				<Field
					error={signatureError}
					label='Signature of the patient'
					required
				>
					<SignaturePad
						name='signature'
						onValueChange={(dataUrl) => {
							setSignature(dataUrl);
							if (dataUrl) setSignatureError(undefined);
						}}
					/>
				</Field>
				<Button type='submit'>Save the consent</Button>
			</form>
		</Example>
	);
};
