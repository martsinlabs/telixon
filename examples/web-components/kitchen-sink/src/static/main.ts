import { installAllRegions } from '@telixon/core/all';
import { defineTelixonElements } from '@telixon/web-components';
import '@telixon/web-components/flags/flags.css';

// The page offers every region, installed once before the elements come to life.
installAllRegions();
defineTelixonElements();

const form = document.querySelector<HTMLFormElement>('#contact');
const field = document.querySelector('telixon-phone-field');
const value = document.querySelector<HTMLOutputElement>('#value');
const submitted = document.querySelector<HTMLOutputElement>('#submitted');
if (form === null || field === null || value === null || submitted === null)
  throw new Error('The page lacks the form or its outputs.');

field.addEventListener('telixon-change', (event) => {
  value.value = String(event.detail.value);
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  submitted.value = String(new FormData(form).get('phone'));
});
