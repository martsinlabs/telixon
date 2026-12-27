# Angular playground demo

This Angular application has one custom element, a phone field with a region picker, bound to one
of the three form APIs the package supports. The docs build it and embed it in the Angular tab of
the [input playground](https://telixon.dev/playground/input/?tech=angular), where the configuration
panel drives its properties.

## Run

```bash
pnpm build
pnpm --filter @telixon/example-angular-playground start
```

`ng serve` serves the field at http://localhost:4200.

## How the docs use it

`main.ts` registers the component as the custom element `telixon-playground-demo`. The docs `demos`
script builds the application and copies `dist/browser` into
`apps/docs/public/demos/angular-playground`, from where the playground loads the script and the
stylesheet on the first visit to its Angular tab. The playground sets the element's `options`,
`formApi`, `picker`, `required`, `disabled`, `readonly`, and `initialValue` properties. It listens
to the `phoneReady` and `valueChange` events for the state panel.

`contact.css` is the stylesheet the playground shows for the Angular field. A test in the docs
keeps the two identical.
