import styled, { css } from 'styled-components';

// Frame colours (purple gradient, green progress). White text on the darkest
// gradient stop is about 11:1 and on the lightest about 6:1 (WCAG AA).
const PURPLE_DARK = '#2a1a8f';
const PURPLE_LIGHT = '#5b3fd6';
const GREEN = '#3ee08f';

export default styled.div(() => {
  return css`
    container-type: inline-size;

    .frame {
      display: grid;
      grid-template-columns: minmax(16rem, 1fr) minmax(0, 2.4fr);
      border-radius: 1rem;
      overflow: hidden;
    }

    @container (max-width: 48rem) {
      .frame {
        grid-template-columns: minmax(0, 1fr);
      }
    }

    .panel {
      padding: 1.5rem;
      background: linear-gradient(160deg, ${PURPLE_DARK}, ${PURPLE_LIGHT});
    }

    .panel,
    .panel * {
      color: #fff;
    }

    .main {
      padding: 1.5rem;
    }

    .chip {
      align-self: flex-start;
      padding: 0.25rem 0.75rem;
      border-radius: 1rem;
      background: rgb(255 255 255 / 15%);
      letter-spacing: 0.1em;
      text-transform: uppercase;
    }

    .chip::before {
      content: '';
      display: inline-block;
      width: 0.5rem;
      height: 0.5rem;
      margin-inline-end: 0.5rem;
      border-radius: 50%;
      background: ${GREEN};
    }

    .checklist {
      list-style: none;
      margin: 0;
      padding: 0;
    }

    .checklist li {
      display: flex;
      gap: 0.75rem;
      margin-block-end: 0.75rem;
    }

    .step {
      display: inline-grid;
      place-items: center;
      flex: none;
      width: 1.75rem;
      height: 1.75rem;
      border: 1px solid rgb(255 255 255 / 60%);
      border-radius: 0.5rem;
    }

    .is-done .step {
      border-color: ${GREEN};
      background: ${GREEN};
      color: ${PURPLE_DARK};
    }

    .sub,
    .mono {
      font-family: ui-monospace, monospace;
    }

    .main :focus-visible {
      outline: 2px solid ${PURPLE_LIGHT};
      outline-offset: 2px;
    }
  `;
});

/** Progress ring drawn with a conic gradient; $value is 0..1. */
export const ProgressRing = styled.span<{ $value: number }>(({ $value }) => {
  return css`
    width: 3.5rem;
    height: 3.5rem;
    flex: none;
    border-radius: 50%;
    background:
      radial-gradient(closest-side, ${PURPLE_DARK} 78%, transparent 80%),
      conic-gradient(${GREEN} ${$value * 360}deg, rgb(255 255 255 / 25%) 0);
    transition: background 0.3s;
  `;
});

/** Decorative car drawing in the left panel. */
export const CarIllustration = styled.svg(() => {
  return css`
    align-self: center;
    width: 12rem;
    margin-block-start: auto;

    .body {
      fill: #f1edff;
    }

    .wheel {
      fill: ${PURPLE_DARK};
      stroke: #f1edff;
      stroke-width: 3;
    }
  `;
});
