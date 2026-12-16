import styled, { createGlobalStyle, css } from 'styled-components';

/** Root class of the editable screen; the global rules below apply only while it is on the page. */
export const ROOT_CLASS = 'areteans-car-service-create';

// Colours from the Sprint2 frame. White on the darkest gradient stop is ~12:1 and on the
// lightest ~5:1; dark text on white and the muted greys are >= 4.5:1 (WCAG AA).
const INDIGO = '#2b1d8f';
const VIOLET = '#6a4ff0';
const PURPLE = '#5a3fe0';
const PURPLE_SOFT = '#efebff';
const GREEN = '#46e3a0';
const GREEN_DARK = '#13865a';
const INK = '#1d1b3a';
const MUTED = '#5f6385';
const LINE = '#e4e6f0';
const RED = '#d92b43';
const MONO = "ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace";

/**
 * Pega renders its own Cancel / Fill with sample data / Submit bar under the assignment.
 * This component submits (finishAssignment) and cancels (cancelCreateStageAssignment) itself,
 * so that bar is a duplicate. No Constellation API hides it, so these rules do, scoped with
 * :has() to the dialog or form that contains this component. If Pega changes its DOM,
 * the rules stop matching and Pega's bar simply reappears.
 */
export const HideAssignmentActions = createGlobalStyle`
  /* Create modal (Cosmos Modal, role=dialog): widen it to fit the two-panel frame. */
  [role='dialog']:has(.${ROOT_CLASS}) {
    width: min(78rem, 95vw) !important;
    max-width: 95vw !important;
    padding: 0 !important;
    overflow: hidden !important;
  }

  /* Let the frame fill the dialog edge to edge: drop the modal body padding on the
     elements between the dialog and this component (ancestors only). */
  [role='dialog']:has(.${ROOT_CLASS}) :has(.${ROOT_CLASS}) {
    padding: 0 !important;
  }

  /* Modal header (title, Minimize modal, Close modal): duplicates our title and close button.
     Our close button calls cancelCreateStageAssignment, so it stays the way out. */
  [role='dialog']:has(.${ROOT_CLASS}) header,
  /* Modal action bar: the Cosmos Modal footer that holds Pega's buttons. */
  [role='dialog']:has(.${ROOT_CLASS}) footer,
  /* Inline assignment (no modal): the button row that follows the form body. */
  form:has(.${ROOT_CLASS}) > :last-child:not(:has(.${ROOT_CLASS})):has(button) {
    display: none !important;
  }
`;

export default styled.div(() => {
  return css`
    container-type: inline-size;
    color: ${INK};

    .frame {
      display: grid;
      grid-template-columns: minmax(17rem, 0.47fr) minmax(0, 1fr);
      border-radius: 1.5rem;
      overflow: hidden;
      background: #fff;
    }

    /* Stack only on narrow screens; the frame keeps two columns down to ~900 px. */
    @container (max-width: 56rem) {
      .frame {
        grid-template-columns: minmax(0, 1fr);
      }

      .car {
        display: none;
      }
    }

    .panel {
      position: relative;
      display: flex;
      flex-direction: column;
      gap: 1.5rem;
      padding: 2rem;
      color: #fff;
      background:
        radial-gradient(circle at 85% 12%, rgb(255 255 255 / 18%), transparent 40%),
        linear-gradient(rgb(255 255 255 / 5%) 1px, transparent 1px) 0 0 / 2rem 2rem,
        linear-gradient(90deg, rgb(255 255 255 / 5%) 1px, transparent 1px) 0 0 / 2rem 2rem,
        linear-gradient(165deg, ${INDIGO} 0%, #4a33d8 55%, ${VIOLET} 100%);
    }

    .chip {
      align-self: flex-start;
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.35rem 0.9rem 0.35rem 0.6rem;
      border-radius: 999px;
      background: rgb(255 255 255 / 14%);
      font-size: 0.85rem;
      letter-spacing: 0.16em;
      text-transform: uppercase;
    }

    .chip::before {
      content: '';
      width: 0.6rem;
      height: 0.6rem;
      border-radius: 50%;
      background: ${GREEN};
      box-shadow: 0 0 0 3px rgb(70 227 160 / 30%);
    }

    .title {
      margin: 0;
      line-height: 1.05;
      color: #fff;
    }

    .title-light,
    .title-bold {
      display: block;
    }

    .title-light {
      font-size: 2.4rem;
      font-weight: 300;
    }

    .title-bold {
      font-size: 2.6rem;
      font-weight: 800;
    }

    .help {
      margin: 0;
      font-size: 1.05rem;
      line-height: 1.5;
      color: rgb(255 255 255 / 90%);
    }

    .progress {
      display: flex;
      align-items: center;
      gap: 1.25rem;
    }

    .ring {
      flex: none;
      width: 4.5rem;
      height: 4.5rem;
      transform: rotate(-90deg);
    }

    .ring circle {
      fill: none;
      stroke-width: 6;
    }

    .ring-track {
      stroke: rgb(70 227 160 / 30%);
    }

    .ring-value {
      stroke: ${GREEN};
      stroke-linecap: round;
      transition: stroke-dasharray 0.3s;
    }

    .progress-count {
      display: block;
      font-size: 1.9rem;
      font-weight: 700;
      line-height: 1.1;
    }

    .progress-text {
      display: block;
      font-size: 1.05rem;
    }

    .checklist {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      gap: 1rem;
    }

    .checklist li {
      display: flex;
      gap: 1rem;
      align-items: flex-start;
    }

    .step {
      display: inline-grid;
      place-items: center;
      flex: none;
      width: 2rem;
      height: 2rem;
      border: 1.5px solid rgb(255 255 255 / 60%);
      border-radius: 0.6rem;
      font-size: 0.9rem;
    }

    .is-done .step {
      border-color: ${GREEN};
      background: ${GREEN};
      color: ${INDIGO};
      box-shadow: 0 0 0 4px rgb(255 255 255 / 12%);
    }

    .step-text {
      display: grid;
      gap: 0.35rem;
      padding-block-start: 0.2rem;
    }

    .step-label {
      font-size: 1.1rem;
      color: rgb(255 255 255 / 85%);
    }

    .is-done .step-label {
      font-weight: 700;
      color: #fff;
    }

    .step-value {
      font-family: ${MONO};
      font-size: 0.95rem;
      color: rgb(255 255 255 / 88%);
      overflow-wrap: anywhere;
    }

    .car {
      align-self: flex-end;
      width: min(15rem, 80%);
      margin-block-start: auto;
    }

    .car .shadow {
      fill: rgb(20 10 80 / 55%);
    }

    .car .speed {
      stroke: rgb(255 255 255 / 70%);
      stroke-width: 3;
      stroke-linecap: round;
    }

    .car .body {
      fill: #f3f0ff;
    }

    .car .window {
      fill: #a99bf2;
    }

    .car .tail {
      fill: #ff5a6e;
    }

    .car .head {
      fill: #ffc94d;
    }

    .car .wheel {
      fill: #231a63;
    }

    .car .hub {
      fill: #c9c2f5;
    }

    .main {
      display: flex;
      flex-direction: column;
      gap: 1.75rem;
      padding: 2rem;
      min-width: 0;
    }

    .topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
    }

    .crumbs {
      font-size: 1.05rem;
      color: ${MUTED};
    }

    .crumbs strong {
      color: ${INK};
      font-size: 1.15rem;
      font-weight: 700;
    }

    .icon-btn {
      display: inline-grid;
      place-items: center;
      width: 2.75rem;
      height: 2.75rem;
      border: 0;
      border-radius: 0.75rem;
      background: #f1f2f8;
      color: ${INK};
      cursor: pointer;
    }

    .icon-btn:hover {
      background: #e6e8f2;
    }

    .cards {
      display: grid;
      grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
      gap: 1.25rem;
      align-items: stretch;
    }

    @container (max-width: 62rem) {
      .cards {
        grid-template-columns: minmax(0, 1fr);
      }
    }

    .side {
      display: flex;
      flex-direction: column;
      gap: 1.25rem;
      min-width: 0;
    }

    .card {
      display: flex;
      flex-direction: column;
      gap: 1rem;
      padding: 1.25rem;
      border: 1.5px solid ${LINE};
      border-radius: 1rem;
      background: #fbfbfe;
      min-width: 0;
    }

    .card-vehicle {
      border: 2px solid ${PURPLE};
      background: #fff;
      box-shadow: 0 0 0 6px ${PURPLE_SOFT};
    }

    .card-contact {
      flex: 1;
    }

    .card.has-error {
      border-color: ${RED};
    }

    .card-button {
      display: block;
      width: 100%;
      padding: 0;
      border: 0;
      border-radius: 0.75rem;
      background: transparent;
      font: inherit;
      text-align: start;
      cursor: pointer;
    }

    .card-head {
      display: flex;
      align-items: center;
      gap: 1rem;
    }

    .tile {
      display: inline-grid;
      place-items: center;
      flex: none;
      width: 3.25rem;
      height: 3.25rem;
      border-radius: 0.9rem;
    }

    /* Frame icons: ~24 px at full strength of the tile colour. */
    .tile svg {
      width: 1.5rem;
      height: 1.5rem;
      opacity: 1;
      fill: currentColor;
      stroke: currentColor;
      stroke-width: 0.5px;
    }

    .tile-vehicle {
      background: ${PURPLE_SOFT};
      color: ${PURPLE};
    }

    .tile-customer {
      background: #e3f6fb;
      color: #117a95;
    }

    .tile-contact {
      background: #fff0e4;
      color: #b8530f;
    }

    .card-titles {
      display: grid;
      gap: 0.2rem;
      flex: 1;
      min-width: 0;
    }

    .card-label {
      font-size: 0.85rem;
      font-weight: 600;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: ${MUTED};
    }

    .req {
      color: ${RED};
    }

    .opt {
      text-transform: none;
      letter-spacing: 0;
      font-weight: 400;
    }

    .card-sub {
      font-size: 1.15rem;
      color: ${INK};
      overflow-wrap: anywhere;
    }

    .card-sub.is-placeholder,
    .card-contact .card-sub {
      color: ${MUTED};
    }

    .ok {
      flex: none;
      color: ${GREEN_DARK};
    }

    .search {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 0.7rem 0.75rem 0.7rem 1rem;
      border: 1.5px solid ${LINE};
      border-radius: 0.8rem;
      background: #fff;
      color: ${MUTED};
    }

    .search:focus-within {
      border-color: ${PURPLE};
      box-shadow: 0 0 0 3px ${PURPLE_SOFT};
    }

    .search input {
      flex: 1;
      min-width: 0;
      border: 0;
      outline: none;
      background: transparent;
      font: inherit;
      font-family: ${MONO};
      font-size: 1rem;
      color: ${INK};
    }

    .search input::placeholder {
      color: ${MUTED};
    }

    .count {
      flex: none;
      padding: 0.2rem 0.6rem;
      border-radius: 0.5rem;
      background: ${PURPLE_SOFT};
      color: ${PURPLE};
      font-family: ${MONO};
      font-size: 0.9rem;
    }

    .vin-list,
    .option-list,
    .chips {
      display: grid;
      gap: 0.6rem;
    }

    .vin {
      display: flex;
      align-items: center;
      gap: 1rem;
      width: 100%;
      padding: 0.8rem 1rem;
      border: 1.5px solid ${LINE};
      border-radius: 0.8rem;
      background: #fff;
      color: ${MUTED};
      font: inherit;
      text-align: start;
      cursor: pointer;
    }

    .vin:hover {
      border-color: #c8bff7;
    }

    .vin-tag {
      padding: 0.15rem 0.45rem;
      border-radius: 0.4rem;
      background: #f0f1f6;
      font-family: ${MONO};
      font-size: 0.8rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      color: ${MUTED};
    }

    .vin-code {
      flex: 1;
      font-family: ${MONO};
      font-size: 1.15rem;
      letter-spacing: 0.04em;
      overflow-wrap: anywhere;
    }

    .vin.is-on {
      border-color: ${PURPLE};
      background: #f5f2ff;
      color: ${INK};
    }

    .vin.is-on .vin-code {
      font-weight: 700;
    }

    .vin.is-on .vin-tag {
      background: ${PURPLE};
      color: #fff;
    }

    .option {
      width: 100%;
      padding: 0.6rem 0.9rem;
      border: 1.5px solid ${LINE};
      border-radius: 0.7rem;
      background: #fff;
      color: ${INK};
      font: inherit;
      text-align: start;
      cursor: pointer;
    }

    .option[aria-checked='true'] {
      border-color: ${PURPLE};
      background: #f5f2ff;
    }

    /* Left-aligned, stacked under the subtitle column (tile 3.25rem + gap 1rem). */
    .chips {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      padding-inline-start: 4.25rem;
      text-align: start;
    }

    .chips .chip-person {
      margin: 0;
      align-self: flex-start;
    }

    .chip-person {
      display: inline-flex;
      align-items: center;
      gap: 0.75rem;
      padding: 0.35rem 1.1rem 0.35rem 0.35rem;
      border: 1.5px solid ${LINE};
      border-radius: 999px;
      background: #fff;
      color: ${INK};
      font: inherit;
      font-size: 1.05rem;
      cursor: pointer;
    }

    .chip-person.is-on {
      border-color: ${PURPLE};
      background: #f5f2ff;
      box-shadow: 0 0 0 3px ${PURPLE_SOFT};
    }

    .initials {
      display: inline-grid;
      place-items: center;
      width: 2.25rem;
      height: 2.25rem;
      border-radius: 50%;
      font-size: 0.8rem;
      font-weight: 700;
      color: ${INK};
    }

    .tone-0 {
      background: #ffe1cf;
    }

    .tone-1 {
      background: #d9f1fd;
    }

    .tone-2 {
      background: #e6e0ff;
    }

    .tone-3 {
      background: #d8f6e6;
    }

    .hint {
      padding-inline-start: 4.25rem;
    }

    .footer {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
    }

    .keys {
      color: ${MUTED};
      font-size: 0.95rem;
    }

    .keys kbd {
      padding: 0.15rem 0.5rem;
      border: 1px solid ${LINE};
      border-radius: 0.4rem;
      background: #f7f8fb;
      font: inherit;
      color: ${INK};
    }

    .actions {
      display: flex;
      align-items: center;
      gap: 1rem;
    }

    .btn-cancel {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.85rem 1.5rem;
      border: 1.5px solid ${LINE};
      border-radius: 1rem;
      background: #fff;
      color: ${INK};
      font: inherit;
      font-size: 1.15rem;
      font-weight: 600;
      cursor: pointer;
    }

    .btn-cancel svg {
      color: ${RED};
    }

    .btn-cancel span {
      text-decoration: underline ${RED} 2px;
      text-underline-offset: 0.35rem;
    }

    .btn-create {
      display: inline-flex;
      align-items: center;
      gap: 1.5rem;
      padding: 0.9rem 1rem 0.9rem 1.75rem;
      border: 0;
      border-radius: 1rem;
      background: linear-gradient(100deg, #4b35e0 0%, #6f4cf0 55%, #2a7fd0 100%);
      color: #fff;
      font: inherit;
      font-size: 1.2rem;
      font-weight: 700;
      box-shadow: 0 0 0 5px #e4defd;
      cursor: pointer;
    }

    .btn-create:disabled {
      opacity: 0.7;
      cursor: progress;
    }

    .arrow {
      display: inline-grid;
      place-items: center;
      width: 2.25rem;
      height: 2.25rem;
      border-radius: 0.6rem;
      background: rgb(255 255 255 / 22%);
    }

    /* Visible focus on every control (AC7). */
    button:focus-visible {
      outline: 3px solid ${PURPLE};
      outline-offset: 2px;
    }

    .btn-create:focus-visible {
      box-shadow: 0 0 0 5px #c9bcfb;
    }
  `;
});
