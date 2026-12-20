// Finds the message text
const message = document.getElementById('message');
// Finds the loading bar
const bar = document.getElementById('bar');
// Finds the retry button
const button = document.getElementById('retry');

// Every time the main process sends a status, updates the screen
window.encore.onStatus((status) => {
  // Shows the received text
  message.textContent = status.text;
  // Hides the bar if there was an error
  bar.hidden = status.error;
  // Shows the button only if there was an error
  button.hidden = !status.error;
// End of the function
});

// When the button is pressed, asks to try again
button.addEventListener('click', () => window.encore.retry());
