import styled, { css } from 'styled-components';

// The uppercase text input has a green background (white text contrast about 5:1, WCAG AA).
// Cosmos Input has no background prop, so the input element is styled here.
export default styled.div(() => {
  return css`
    margin: 0px 0;

    input {
      background-color: #1a7f37;
      color: #ffffff;
    }

    input::placeholder {
      color: rgba(255, 255, 255, 0.8);
    }
  `;
});
