const router = require('express').Router();
const { body } = require('express-validator');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');
const c = require('../controllers/monitorController');

const rules = (optional) => {
  const f = (chain) => (optional ? chain.optional() : chain);
  return [
    f(body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 80 })),
    f(body('url').trim().isURL({ protocols: ['http', 'https'], require_protocol: true, require_tld: false }).withMessage('A full http(s) URL is required')),
    body('intervalMinutes').optional().isInt({ min: 1, max: 60 }).withMessage('Interval must be 1-60 minutes').toInt(),
    body('expectedStatus').optional().isInt({ min: 100, max: 599 }).withMessage('Status must be 100-599').toInt(),
    body('isActive').optional().isBoolean().withMessage('isActive must be true or false').toBoolean(),
  ];
};

router.use(auth);
router.get('/', c.list);
router.post('/', rules(false), validate, c.create);
router.get('/:id', c.get);
router.patch('/:id', rules(true), validate, c.update);
router.delete('/:id', c.remove);
router.delete('/:id', c.remove);
router.get('/:id/stats', c.stats);
router.get('/:id/checks', c.checks);


module.exports = router;