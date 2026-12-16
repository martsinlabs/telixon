import { installAllRegions } from '@telixon/core/all';
import { defineTelixonElements } from '@telixon/web-components';
import '@telixon/web-components/flags/flags.css';

installAllRegions();
defineTelixonElements();

const form = document.querySelector<HTMLFormElement>('#contact');
const field = document.querySelector('telixon-phone-field');
const value = document.querySelector<HTMLOutputElement>('#value');
const error = document.querySelector<HTMLOutputElement>('#error');
const submitted = document.querySelector<HTMLOutputElement>('#submitted');
if (form === null || field === null || value === null || error === null || submitted === null)
  throw new Error('The page lacks the form or its outputs.');

field.addEventListener('telixon-change', (event) => {
  value.value = String(event.detail.value);
});

field.addEventListener('telixon-state', () => {
  error.value = field.fault === null ? 'none' : field.validationMessage;
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  submitted.value = String(new FormData(form).get('phone'));
});
