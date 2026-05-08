# FilePage right side surpport multi-page

- use array to manage FilePage right side EditArea data
- When I drag one txt file to right area
  - if it has been in right side already, do nothing
  - if the txt is new in right side, if right side do not have any page, it use full right side
- if the txt is new in right side, if right side has some pages, depend on the release mouse position to lay the new EditArea
  - if mouse release at left of one EditArea, than new EditArea show on the left of the existing EditArea, if mouse release at right of one EditArea, new page show on the right of the existing EditArea. When I use 'x' button to click one EditArea, ensure other existing EditArea can adaptive layout
- mouse click to open a txt if it do not in the right side, always replace the leftmost EditArea, if it has been right side, do nothing
