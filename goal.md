# make the FilePage right side really can used to edit

- create a new component EditArea.tsx
- I click FilePage's left side bar txt, it read and pass content to a new EditArea component and show it in the right side editing area
- I can edit text in the right side EditArea
- use debounce write back disk strategy, if user keyboard start typing and stop after 2 seconds, write the content back to disk txt file
